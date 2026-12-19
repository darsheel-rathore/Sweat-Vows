'use client';

import type { ComponentProps } from 'react';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ busy = 'Saving…', className = 'btn', children, ...rest }: ComponentProps<'button'> & { busy?: string }) {
  const { pending } = useFormStatus();
  return <button {...rest} className={className} disabled={pending}>{pending ? busy : children}</button>;
}
