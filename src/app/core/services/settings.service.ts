import { Injectable, signal } from '@angular/core';
import { Settings } from '../models/app.models';

const STORAGE_KEY = 'sqlpilot.settings';

const DEFAULT_SETTINGS: Settings = {
  chatMode: 'stream',
  historyMode: 'memory',
  useMockData: true,
  apiBaseUrl: 'http://localhost:8080/api/v1'
};

/** Servicio singleton con las preferencias de la app, persistidas en localStorage. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  /**
   * El valor inicial del signal se calcula con `load()` al crear el servicio.
   * En Angular 15 se haría en `ngOnInit` o en el constructor; aquí el propio
   * inicializador del campo deja el estado listo desde el primer momento.
   */
  readonly settings = signal<Settings>(this.load());

  /**
   * Actualiza solo algunas opciones. `Partial<Settings>` hace que todos los
   * campos sean opcionales; el spread (`{ ...actual, ...patch }`) conserva los
   * valores no enviados (patrón equivalente al `{ ...state, ...changes }` de Redux).
   */
  update(patch: Partial<Settings>): void {
    const next = { ...this.settings(), ...patch };
    this.settings.set(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  /**
   * Lee las preferencias guardadas y las fusiona con los valores por defecto,
   * para que versiones antiguas sin algún campo sigan funcionando.
   * Si localStorage es inaccesible o el JSON es inválido, devuelve los defaults.
   */
  private load(): Settings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) as Partial<Settings> } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
