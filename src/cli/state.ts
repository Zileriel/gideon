type Cancellable = { cancel: () => void };

let active: Cancellable | null = null;

export function registerActiveSession(session: Cancellable): void {
  active = session;
}

export function unregisterActiveSession(): void {
  active = null;
}

export function handleSigint(): boolean {
  if (active) {
    active.cancel();
    return true;
  }
  return false;
}
