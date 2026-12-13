// Adapted from shadcn/ui new-york-v4 dialog (MIT); local CSS, modular Radix imports.
import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
export const Dialog = DialogPrimitive.Root,
  DialogTitle = DialogPrimitive.Title,
  DialogClose = DialogPrimitive.Close;
export function DialogContent({ className = '', children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="shade" />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={'dialog ' + className}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
