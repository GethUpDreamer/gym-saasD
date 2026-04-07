import { IsArray, IsUUID } from 'class-validator';

/** System use: map a role to permissions without code deploys. */
export class AttachRolePermissionsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  permissionIds: string[];
}
