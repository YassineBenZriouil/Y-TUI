import { createElement, type ReactNode } from 'react';
import { getReconciler } from '../core/reconciler.js';
import { useAppInternals } from '../hooks/context.js';

export interface PortalProps {
  children?: ReactNode;
  /** Stacking order among portals (higher is on top). Default 0. */
  zIndex?: number | undefined;
}

/**
 * Render children in the overlay layer, above the whole app, in a
 * full-screen, mouse-transparent column box. Use for modals, toasts,
 * dropdowns and tooltips. Theme and other React context flow through.
 */
export function Portal({ children, zIndex = 0 }: PortalProps): ReactNode {
  const app = useAppInternals();
  const layer = createElement(
    'ytui-box',
    {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      flexDirection: 'column',
      pointerEvents: 'none',
      zIndex,
    },
    children,
  );
  return getReconciler().createPortal(layer, app.overlay, null, null);
}
