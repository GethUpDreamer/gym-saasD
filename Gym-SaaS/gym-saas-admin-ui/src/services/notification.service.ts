import { toast } from 'sonner';

const DURATION_MS = 4000;

export function notifySuccess(message: string) {
  toast.success(message, { duration: DURATION_MS });
}

export function notifyError(message: string) {
  toast.error(message, { duration: DURATION_MS });
}

export function notifyInfo(message: string) {
  toast(message, { duration: DURATION_MS });
}

export function notifyWarning(message: string) {
  toast.warning(message, { duration: DURATION_MS });
}

export function notifyLoading(message: string) {
  return toast.loading(message);
}

export function dismissNotification(id?: string | number) {
  toast.dismiss(id);
}

