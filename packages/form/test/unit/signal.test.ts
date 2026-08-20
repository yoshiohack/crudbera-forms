import { describe, expect, it } from 'vitest';
import { Signal } from '../../src/reactives/signal';

describe('Signal', () => {
  it('expone el valor inicial y actualiza el estado', () => {
    const signal = new Signal(1);
    expect(signal.get()).toBe(1);
    signal.set(2);
    expect(signal.get()).toBe(2);
  });

  it('soporta actualizaciones funcionales', () => {
    const signal = new Signal(1);
    signal.set((previous) => previous + 1);
    expect(signal.get()).toBe(2);
  });

  it('notifica a los suscriptores solo ante cambios reales', () => {
    const signal = new Signal(1);
    let calls = 0;
    signal.subscribe(() => {
      calls++;
    });
    signal.set(1);
    signal.set(2);
    signal.set(2);
    expect(calls).toBe(1);
  });

  it('permite desuscribirse', () => {
    const signal = new Signal(1);
    let calls = 0;
    const unsubscribe = signal.subscribe(() => {
      calls++;
    });
    signal.set(2);
    unsubscribe();
    signal.set(3);
    expect(calls).toBe(1);
  });
});
