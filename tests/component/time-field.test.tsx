import { QueryClient } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TimeField } from '@/components/ui/time-field';
import { queryWrapper } from './query-wrapper';

// Q9.1–Q9.3: the two-box time picker, 24 h (phase 1 of docs/selector-de-hora-plan.md).

// 13:07 UTC is 07:07 in Costa Rica.
const now = () => new Date('2026-12-16T13:07:00Z');

/** The signed-in user's format comes from the session view (Q9.4). */
function session(timeFormat: '24h' | '12h' = '24h') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['session'], { personName: 'Fran', email: null, timeFormat });
  return queryWrapper(client).wrapper;
}

function inForm(props: Partial<React.ComponentProps<typeof TimeField>> = {}, timeFormat: '24h' | '12h' = '24h') {
  const utils = render(
    <form aria-label="f">
      <label htmlFor="start">Entrada</label>
      <TimeField id="start" name="start_time" label="Entrada" now={now} {...props} />
    </form>,
    { wrapper: session(timeFormat) },
  );
  const hidden = () => (utils.container.querySelector('input[type="hidden"][name="start_time"]') as HTMLInputElement).value;
  return { ...utils, hidden, form: screen.getByRole('form', { name: 'f' }) as HTMLFormElement };
}

const hourBox = () => screen.getByLabelText('Entrada');
const minuteBox = () => screen.getByLabelText('Entrada, minutos');

describe('<TimeField> Q9.1 typing', () => {
  it('starts empty (Q9.2) and types 7 then 30 as 07:30, jumping to the minutes', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm();
    expect(hourBox()).toHaveValue('');
    expect(hidden()).toBe('');

    await user.click(hourBox());
    await user.keyboard('7');
    expect(minuteBox()).toHaveFocus();
    await user.keyboard('30');
    expect(hidden()).toBe('07:30');

    await user.tab();
    expect(hourBox()).toHaveValue('07');
    expect(minuteBox()).toHaveValue('30');
  });

  it('waits for a second digit when the hour can be longer (1 → 16)', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm();
    await user.click(hourBox());
    await user.keyboard('1');
    expect(hourBox()).toHaveFocus();
    await user.keyboard('645');
    expect(hidden()).toBe('16:45');
  });

  it('Backspace in empty minutes goes back to the hour', async () => {
    const user = userEvent.setup();
    inForm();
    await user.click(hourBox());
    await user.keyboard('8');
    expect(minuteBox()).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(hourBox()).toHaveFocus();
  });

  it('a filled or pasted HH:MM goes into both boxes', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm();
    await user.click(hourBox());
    await user.paste('20:00');
    expect(hidden()).toBe('20:00');
    expect(minuteBox()).toHaveValue('00');
  });

  it('an hour out of range shows the error and blocks the form', async () => {
    const user = userEvent.setup();
    const { form, hidden } = inForm();
    await user.click(hourBox());
    await user.keyboard('25');
    expect(screen.getByText('La hora va de 00 a 23.')).toBeInTheDocument();
    expect(hidden()).toBe('');
    expect(form.checkValidity()).toBe(false);
  });

  it('required: an empty field blocks the form', () => {
    const { form } = inForm({ required: true });
    expect(form.checkValidity()).toBe(false);
  });

  it('editing shows the saved value, seconds dropped', () => {
    const { hidden } = inForm({ defaultValue: '07:30:00' });
    expect(hourBox()).toHaveValue('07');
    expect(minuteBox()).toHaveValue('30');
    expect(hidden()).toBe('07:30');
  });

  it('Q9.2 Ahora puts the current minute in Costa Rica', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm();
    await user.click(screen.getByRole('button', { name: 'Ahora, Entrada' }));
    expect(hidden()).toBe('07:07');
  });
});

describe('<TimeField> controlled (Registrar horas, Calculadora)', () => {
  function Controlled({ initial, onChange }: { initial: string | null; onChange: (v: string | null) => void }) {
    const [value, setValue] = useState(initial);
    return (
      <>
        <label htmlFor="c">Entrada</label>
        <TimeField id="c" label="Entrada" value={value} onChange={(v) => { setValue(v); onChange(v); }} now={now} />
        <button type="button" onClick={() => setValue('20:00')}>Proponer</button>
      </>
    );
  }

  it('reports the time as it is typed, and null while it is invalid', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled initial={null} onChange={onChange} />, { wrapper: session() });
    await user.click(hourBox());
    await user.keyboard('7');
    await user.keyboard('30');
    expect(onChange).toHaveBeenLastCalledWith('07:30');
    await user.clear(minuteBox());
    await user.keyboard('75');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('follows a value set from outside (Q9.2: the job start proposed in Horas)', async () => {
    const user = userEvent.setup();
    render(<Controlled initial={null} onChange={() => {}} />, { wrapper: session() });
    await user.click(screen.getByRole('button', { name: 'Proponer' }));
    expect(hourBox()).toHaveValue('20');
    expect(minuteBox()).toHaveValue('00');
  });
});

describe('<TimeField> Q9.1 the list (wheels in a centered window)', () => {
  const openList = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: 'Elegir de una lista: Entrada' }));
  const selected = (wheel: string) =>
    within(screen.getByRole('listbox', { name: wheel })).getByRole('option', { selected: true });

  it('opens at the field value', async () => {
    const user = userEvent.setup();
    inForm({ defaultValue: '16:45' });
    await openList(user);
    const dialog = screen.getByRole('dialog', { name: 'Entrada' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(selected('Hora')).toHaveTextContent('16');
    expect(selected('Minutos')).toHaveTextContent('45');
  });

  it('opens at the current time when the field is empty, without changing the field', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm();
    await openList(user);
    expect(selected('Hora')).toHaveTextContent('07');
    expect(selected('Minutos')).toHaveTextContent('07');
    expect(hidden()).toBe('');
  });

  it('Listo applies the choice; the field does not change before that', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({ defaultValue: '07:30' });
    await openList(user);
    await user.click(within(screen.getByRole('listbox', { name: 'Minutos' })).getByRole('option', { name: '45' }));
    await user.click(within(screen.getByRole('listbox', { name: 'Hora' })).getByRole('option', { name: '09' }));
    expect(hidden()).toBe('07:30');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(hidden()).toBe('09:45');
    expect(screen.getByRole('button', { name: 'Elegir de una lista: Entrada' })).toHaveFocus();
  });

  it('Cancelar and Esc close without changing the field', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({ defaultValue: '07:30' });
    await openList(user);
    await user.click(within(screen.getByRole('listbox', { name: 'Minutos' })).getByRole('option', { name: '45' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(hidden()).toBe('07:30');

    await openList(user);
    await user.click(within(screen.getByRole('listbox', { name: 'Minutos' })).getByRole('option', { name: '45' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(hidden()).toBe('07:30');
  });

  it('the wheels turn around: ↑ on 00 gives 59 and on hour 00 gives 23', async () => {
    const user = userEvent.setup();
    inForm({ defaultValue: '00:00' });
    await openList(user);
    screen.getByRole('listbox', { name: 'Minutos' }).focus();
    await user.keyboard('{ArrowUp}');
    expect(selected('Minutos')).toHaveTextContent('59');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(selected('Minutos')).toHaveTextContent('01');
    screen.getByRole('listbox', { name: 'Hora' }).focus();
    await user.keyboard('{ArrowUp}');
    expect(selected('Hora')).toHaveTextContent('23');
  });

  it('Ahora inside the window moves the wheels to the current time', async () => {
    const user = userEvent.setup();
    inForm({ defaultValue: '20:15' });
    await openList(user);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ahora' }));
    expect(selected('Hora')).toHaveTextContent('07');
    expect(selected('Minutos')).toHaveTextContent('07');
  });
});

describe('<TimeField> Q9.4 in 12 h', () => {
  const period = () => screen.getByRole('group', { name: 'Entrada: AM o PM' });
  const am = () => within(period()).getByRole('button', { name: 'AM' });
  const pm = () => within(period()).getByRole('button', { name: 'PM' });

  it('starts with neither AM nor PM, and the form asks for one once the field is left', async () => {
    const user = userEvent.setup();
    const { form, hidden } = inForm({}, '12h');
    expect(am()).toHaveAttribute('aria-pressed', 'false');
    expect(pm()).toHaveAttribute('aria-pressed', 'false');
    await user.click(hourBox());
    await user.keyboard('730');
    expect(hidden()).toBe('');
    expect(form.checkValidity()).toBe(false);
    await user.click(document.body);
    expect(screen.getByText('Elija AM o PM.')).toBeInTheDocument();
  });

  it('a save attempt shows the message too', async () => {
    const user = userEvent.setup();
    const { form } = inForm({}, '12h');
    await user.click(hourBox());
    await user.keyboard('730');
    expect(screen.queryByText('Elija AM o PM.')).not.toBeInTheDocument();
    act(() => {
      form.checkValidity();
    });
    expect(screen.getByText('Elija AM o PM.')).toBeInTheDocument();
  });

  it('PM turns 7:30 into 19:30', async () => {
    const user = userEvent.setup();
    const { form, hidden } = inForm({}, '12h');
    await user.click(hourBox());
    await user.keyboard('730');
    await user.click(pm());
    expect(pm()).toHaveAttribute('aria-pressed', 'true');
    expect(hidden()).toBe('19:30');
    expect(form.checkValidity()).toBe(true);
  });

  it('typing p picks PM', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({}, '12h');
    await user.click(hourBox());
    await user.keyboard('730p');
    expect(hidden()).toBe('19:30');
  });

  it('12 AM is midnight', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({}, '12h');
    await user.click(hourBox());
    await user.keyboard('1215');
    await user.click(am());
    expect(hidden()).toBe('00:15');
  });

  it('editing shows the saved time in 12 h with its period chosen', () => {
    const { hidden } = inForm({ defaultValue: '19:05:00' }, '12h');
    expect(hourBox()).toHaveValue('7');
    expect(minuteBox()).toHaveValue('05');
    expect(pm()).toHaveAttribute('aria-pressed', 'true');
    expect(hidden()).toBe('19:05');
  });

  it('the list has an AM/PM wheel and gives back 24 h', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({ defaultValue: '19:30' }, '12h');
    await user.click(screen.getByRole('button', { name: 'Elegir de una lista: Entrada' }));
    const wheel = (name: string) => within(screen.getByRole('listbox', { name }));
    expect(wheel('Hora').getByRole('option', { selected: true })).toHaveTextContent('7');
    expect(wheel('AM o PM').getByRole('option', { selected: true })).toHaveTextContent('PM');
    expect(screen.getByRole('dialog')).toHaveTextContent('7:30 PM');
    await user.click(wheel('AM o PM').getByRole('option', { name: 'AM' }));
    await user.click(wheel('Hora').getByRole('option', { name: '12' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Listo' }));
    expect(hidden()).toBe('00:30');
    expect(am()).toHaveAttribute('aria-pressed', 'true');
  });

  it('the list opens at the current time with its period when the field is empty', async () => {
    const user = userEvent.setup();
    const { hidden } = inForm({}, '12h');
    await user.click(screen.getByRole('button', { name: 'Elegir de una lista: Entrada' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Listo' }));
    expect(hidden()).toBe('07:07');
    expect(am()).toHaveAttribute('aria-pressed', 'true');
  });
});
