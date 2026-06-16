-- =============================================================================
-- Gym SaaS — sample / random-ish test data
-- =============================================================================
-- Run against the Docker Postgres (host port 5433):
--
--   docker exec -i gym-saas-postgres psql -U postgres -d gym_saas < scripts/seed-test-data.sql
--
-- Or from pgAdmin: connect to localhost:5433, database gym_saas, paste & execute.
--
-- Safe to re-run: uses fixed UUIDs + ON CONFLICT DO NOTHING where possible.
-- Keeps the default seeded org (779e1a88-…) and adds a second gym + demo athletes.
-- Payment end dates use CURRENT_DATE so overdue / due-soon alerts work anytime.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- UUID map (for cleanup: DELETE … WHERE id IN (...))
-- ---------------------------------------------------------------------------
-- Default org (existing seed): 779e1a88-1027-4ac0-bb29-61ce602ea823
-- Second org:                 a1000000-0000-4000-8000-000000000001
-- System categories:          b1000000-0000-4000-8000-000000000001 …003
-- Services (default org):     c1000000-0000-4000-8000-000000000001 …003
-- Org athlete categories:     d1000000-0000-4000-8000-000000000001 …004
-- Athletes:                   e1000000-0000-4000-8000-000000000001 …008
-- Subscriptions:              f1000000-0000-4000-8000-000000000001 …008
-- Subscription_services:      f2000000-0000-4000-8000-000000000001 …008
-- Payments:                   01000000-0000-4000-8000-000000000001 …006

-- ---------------------------------------------------------------------------
-- 1) System gym categories (SUPER_ADMIN portal)
-- ---------------------------------------------------------------------------
INSERT INTO categories (id, name, description, "isActive", "createdAt")
VALUES
  ('b1000000-0000-4000-8000-000000000001', 'CrossFit', 'CrossFit & functional fitness', true, NOW()),
  ('b1000000-0000-4000-8000-000000000002', 'Boxing', 'Boxing & combat sports', true, NOW()),
  ('b1000000-0000-4000-8000-000000000003', 'Yoga', 'Yoga & mobility studios', true, NOW())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2) Second organization (multi-tenant testing)
-- ---------------------------------------------------------------------------
INSERT INTO organizations (
  id, name, slug, email, phone, "categoryId",
  "subscriptionPlan", "isActive", "subscriptionEndDate", "createdAt"
)
VALUES (
  'a1000000-0000-4000-8000-000000000001',
  'Iron Forge Gym',
  'iron-forge',
  'hello@ironforge.test',
  '+201112223344',
  'b1000000-0000-4000-8000-000000000001',
  'Pro',
  true,
  (CURRENT_DATE + INTERVAL '90 days')::date,
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Link default gym to a system category when unset
UPDATE organizations
SET "categoryId" = 'b1000000-0000-4000-8000-000000000002'
WHERE id = '779e1a88-1027-4ac0-bb29-61ce602ea823'
  AND "categoryId" IS NULL;

-- ---------------------------------------------------------------------------
-- 3) Org athlete categories
-- ---------------------------------------------------------------------------
INSERT INTO org_athlete_categories (id, "organizationId", name, "isActive", "createdAt", "updatedAt")
VALUES
  ('d1000000-0000-4000-8000-000000000001', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'Boxing', true, NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000002', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'MMA', true, NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000001', 'Strength', true, NOW(), NOW()),
  ('d1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000001', 'Cardio', true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4) Services (monthly prices)
-- ---------------------------------------------------------------------------
INSERT INTO services (id, "organizationId", name, price, "isActive", "createdAt", "updatedAt")
VALUES
  ('c1000000-0000-4000-8000-000000000001', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'Gym access', 50.00, true, NOW(), NOW()),
  ('c1000000-0000-4000-8000-000000000002', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'Personal training', 120.00, true, NOW(), NOW()),
  ('c1000000-0000-4000-8000-000000000003', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'Group class pack', 80.00, true, NOW(), NOW()),
  ('c1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000001', 'Monthly membership', 65.00, true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5) Athletes (Default Gym)
-- ---------------------------------------------------------------------------
INSERT INTO athletes (
  id, "organizationId", "firstName", "lastName", email, phone,
  "dateOfBirth", gender, status, "joinDate", level, category,
  "medicalNotes", "createdAt", "updatedAt"
)
VALUES
  -- Overdue payment (end date 12 days ago)
  ('e1000000-0000-4000-8000-000000000001', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Karim', 'Hassan', 'karim.hassan@test.local', '+201000000001',
   '1995-03-14', 'MALE', 'ACTIVE', '2024-01-10', 'INTERMEDIATE', 'Fitness',
   NULL, NOW(), NOW()),

  -- Due soon (end date in 3 days)
  ('e1000000-0000-4000-8000-000000000002', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Sara', 'Mohamed', 'sara.m@test.local', '+201000000002',
   '1998-07-22', 'FEMALE', 'ACTIVE', '2024-02-01', 'BEGINNER', 'Boxing',
   'Asthma — inhaler on site.', NOW(), NOW()),

  -- Paid up (end date in 45 days)
  ('e1000000-0000-4000-8000-000000000003', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Omar', 'Ali', 'omar.ali@test.local', '+201000000003',
   '1992-11-05', 'MALE', 'ACTIVE', '2023-06-15', 'ADVANCED', 'MMA',
   NULL, NOW(), NOW()),

  -- Partial cash payment (remaining balance)
  ('e1000000-0000-4000-8000-000000000004', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Layla', 'Ibrahim', 'layla.i@test.local', '+201000000004',
   '2000-01-30', 'FEMALE', 'ACTIVE', '2024-08-20', 'BEGINNER', 'Fitness',
   NULL, NOW(), NOW()),

  -- Subscription but no payment yet
  ('e1000000-0000-4000-8000-000000000005', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Youssef', 'Nabil', 'youssef.n@test.local', '+201000000005',
   '1989-09-18', 'MALE', 'ACTIVE', CURRENT_DATE - 7, 'INTERMEDIATE', 'Boxing',
   NULL, NOW(), NOW()),

  -- Inactive member
  ('e1000000-0000-4000-8000-000000000006', '779e1a88-1027-4ac0-bb29-61ce602ea823',
   'Nadia', 'Farouk', NULL, '+201000000006',
   '1996-12-01', 'FEMALE', 'INACTIVE', '2022-04-01', 'BEGINNER', 'Fitness',
   'Paused — travel abroad.', NOW(), NOW()),

  -- Iron Forge Gym athletes
  ('e1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000001',
   'Alex', 'Brown', 'alex.b@ironforge.test', '+44100000007',
   '1991-05-09', 'MALE', 'ACTIVE', '2024-11-01', 'INTERMEDIATE', 'Strength',
   NULL, NOW(), NOW()),

  ('e1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000001',
   'Emma', 'Wilson', 'emma.w@ironforge.test', '+44100000008',
   '1994-08-27', 'FEMALE', 'ACTIVE', '2025-01-15', 'BEGINNER', 'Cardio',
   NULL, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6) Subscriptions + linked services
-- ---------------------------------------------------------------------------
INSERT INTO subscriptions (
  id, "organizationId", "athleteId", "startDate", "endDate", status, "createdAt", "updatedAt"
)
VALUES
  ('f1000000-0000-4000-8000-000000000001', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000001', '2024-01-10', NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000002', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000002', '2024-02-01', NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000003', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000003', '2023-06-15', NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000004', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000004', '2024-08-20', NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000005', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000005', CURRENT_DATE - 7, NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000006', '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000006', '2022-04-01', '2023-03-31', 'CANCELLED', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000007', '2024-11-01', NULL, 'ACTIVE', NOW(), NOW()),
  ('f1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000008', '2025-01-15', NULL, 'ACTIVE', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO subscription_services (id, "subscriptionId", "serviceId")
VALUES
  ('f2000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000003'),
  ('f2000000-0000-4000-8000-000000000003', 'f1000000-0000-4000-8000-000000000003', 'c1000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000004', 'f1000000-0000-4000-8000-000000000004', 'c1000000-0000-4000-8000-000000000002'),
  ('f2000000-0000-4000-8000-000000000005', 'f1000000-0000-4000-8000-000000000005', 'c1000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000006', 'f1000000-0000-4000-8000-000000000006', 'c1000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000007', 'f1000000-0000-4000-8000-000000000007', 'c1000000-0000-4000-8000-000000000004'),
  ('f2000000-0000-4000-8000-000000000008', 'f1000000-0000-4000-8000-000000000008', 'c1000000-0000-4000-8000-000000000004')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 7) Payments (cash-heavy, varied due dates)
-- ---------------------------------------------------------------------------
INSERT INTO payments (
  id, "organizationId", "athleteId", "subscriptionId",
  "totalAmount", "paidAmount", "remainingAmount", months,
  "amountCents", "paymentDate", "startDate", "endDate",
  note, method, status, "createdAt", "updatedAt"
)
VALUES
  -- Karim: overdue (ended 12 days ago) — gym access 50/mo × 1
  ('01000000-0000-4000-8000-000000000001',
   '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000001',
   'f1000000-0000-4000-8000-000000000001',
   50.00, 50.00, 0.00, 1, 5000,
   (CURRENT_DATE - INTERVAL '42 days')::date,
   (CURRENT_DATE - INTERVAL '72 days')::date,
   (CURRENT_DATE - INTERVAL '12 days')::date,
   'Paid cash at desk', 'CASH', 'PAID', NOW(), NOW()),

  -- Sara: due in 3 days — group class 80/mo
  ('01000000-0000-4000-8000-000000000002',
   '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000002',
   'f1000000-0000-4000-8000-000000000002',
   80.00, 80.00, 0.00, 1, 8000,
   (CURRENT_DATE - INTERVAL '27 days')::date,
   (CURRENT_DATE - INTERVAL '27 days')::date,
   (CURRENT_DATE + INTERVAL '3 days')::date,
   'Cash — receipt #1042', 'CASH', 'PAID', NOW(), NOW()),

  -- Omar: paid ahead — 3 months gym access
  ('01000000-0000-4000-8000-000000000003',
   '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000003',
   'f1000000-0000-4000-8000-000000000003',
   150.00, 150.00, 0.00, 3, 15000,
   (CURRENT_DATE - INTERVAL '45 days')::date,
   (CURRENT_DATE - INTERVAL '45 days')::date,
   (CURRENT_DATE + INTERVAL '45 days')::date,
   NULL, 'CASH', 'PAID', NOW(), NOW()),

  -- Layla: partial PT payment — 120 total, 60 paid
  ('01000000-0000-4000-8000-000000000004',
   '779e1a88-1027-4ac0-bb29-61ce602ea823', 'e1000000-0000-4000-8000-000000000004',
   'f1000000-0000-4000-8000-000000000004',
   120.00, 60.00, 60.00, 1, 6000,
   (CURRENT_DATE - INTERVAL '5 days')::date,
   (CURRENT_DATE - INTERVAL '5 days')::date,
   (CURRENT_DATE + INTERVAL '25 days')::date,
   'Half paid cash — rest next visit', 'CASH', 'PENDING', NOW(), NOW()),

  -- Alex @ Iron Forge: overdue 5 days
  ('01000000-0000-4000-8000-000000000005',
   'a1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000007',
   'f1000000-0000-4000-8000-000000000007',
   65.00, 65.00, 0.00, 1, 6500,
   (CURRENT_DATE - INTERVAL '35 days')::date,
   (CURRENT_DATE - INTERVAL '35 days')::date,
   (CURRENT_DATE - INTERVAL '5 days')::date,
   'Cash membership', 'CASH', 'PAID', NOW(), NOW()),

  -- Emma @ Iron Forge: due today
  ('01000000-0000-4000-8000-000000000006',
   'a1000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000008',
   'f1000000-0000-4000-8000-000000000008',
   65.00, 65.00, 0.00, 1, 6500,
   (CURRENT_DATE - INTERVAL '30 days')::date,
   (CURRENT_DATE - INTERVAL '30 days')::date,
   CURRENT_DATE,
   NULL, 'CASH', 'PAID', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Youssef (e…005): intentionally NO payment row — tests “payment not recorded” alert

COMMIT;

-- ---------------------------------------------------------------------------
-- Quick checks after seed
-- ---------------------------------------------------------------------------
-- SELECT name, slug FROM organizations;
-- SELECT "firstName", "lastName", status, category FROM athletes ORDER BY "lastName";
-- SELECT a."firstName", p."endDate", p.status, p."remainingAmount"
--   FROM payments p JOIN athletes a ON a.id = p."athleteId"
--   ORDER BY p."endDate";
