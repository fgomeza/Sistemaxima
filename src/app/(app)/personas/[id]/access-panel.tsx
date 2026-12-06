'use client';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardTitle } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-status';
import { grantFounderAccess, resendInvitation, revokeAccess } from '@/server/actions/people';
import type { ActionState } from '@/server/forms';

// AR-004 one login per person; Q1.5 only founders have access in the MVP.
export function AccessPanel({
  personId,
  hasEmail,
  hasLogin,
  role,
  invitePending,
}: {
  personId: string;
  hasEmail: boolean;
  hasLogin: boolean;
  role: string | null;
  invitePending: boolean;
}) {
  const [state, setState] = useState<ActionState>({ status: 'idle' });
  const [pending, start] = useTransition();
  const isFounder = role === 'founder';
  return (
    <Card>
      <CardTitle>Acceso a la app</CardTitle>
      <p className="mb-3 text-sm text-slate-600">
        Por ahora solo los socios entran. Los trabajadores tendrán acceso a sus horas más adelante.
      </p>
      <p className="mb-3">
        {isFounder ? <Badge tone="green">Socio con acceso</Badge> : hasLogin ? <Badge>Login sin rol de socio</Badge> : <Badge>Sin acceso</Badge>}
        {invitePending && <Badge tone="amber" className="ml-2">Invitación pendiente</Badge>}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {!isFounder && (
          <Button
            disabled={!hasEmail || pending}
            onClick={() => start(async () => setState(await grantFounderAccess(personId)))}
          >
            Dar acceso de socio
          </Button>
        )}
        {isFounder && invitePending && (
          <Button variant="secondary" disabled={pending} onClick={() => start(async () => setState(await resendInvitation(personId)))}>
            Reenviar invitación
          </Button>
        )}
        {isFounder && (
          <Button variant="danger" disabled={pending} onClick={() => start(async () => setState(await revokeAccess(personId)))}>
            Quitar acceso
          </Button>
        )}
        {!hasEmail && !isFounder && <span className="text-sm text-slate-600">Agrega un correo primero.</span>}
        <FormMessage state={state} />
      </div>
    </Card>
  );
}
