import { Injectable, signal } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import { AppUser } from '../models/app.models';

const STORAGE_KEY = 'sqlpilot.user';

/**
 * Clase abstracta usada como *token de inyección* y como contrato: el componente
 * depende de `AuthService`, y `app.config.ts` decide qué implementación se inyecta
 * (en este caso `MockAuthService`). En Angular 15 se hacía lo mismo con una
 * interfaz + token InjectionToken, o directamente con una clase base.
 */
export abstract class AuthService {
  /**
   * Estado del usuario como signal (Angular 16+). Reemplaza al BehaviorSubject
   * de Angular 15: se lee *llamándolo* (`user()`), se escribe con `.set()` y la
   * template se actualiza sola cuando cambia, sin `async` pipe ni subscribe.
   */
  readonly user = signal<AppUser | null>(null);

  /** `abstract` obliga a las implementaciones a devolver un Observable<AppUser>. */
  abstract login(email: string, password: string): Observable<AppUser>;
  abstract register(name: string, email: string, password: string): Observable<AppUser>;
  abstract logout(): void;

  /** `user()` con paréntesis es la lectura del signal; equivale a `user.value`. */
  isAuthenticated(): boolean {
    return this.user() !== null;
  }
}

/**
 * Implementación falsa del login: no valida la contraseña, solo simula latencia
 * y guarda el usuario en localStorage. `providedIn: 'root'` la registra como
 * singleton (equivalente a declararla en los providers del AppModule).
 */
@Injectable({ providedIn: 'root' })
export class MockAuthService extends AuthService {
  /** Restaura la sesión anterior al arrancar; si el JSON está corrupto, lo descarta. */
  constructor() {
    super();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.user.set(JSON.parse(raw) as AppUser);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  /**
   * Simula el login. `of(user)` crea un Observable con un único valor, `delay(600)`
   * simula 600 ms de red y `tap()` ejecuta un efecto secundario (persistir) sin
   * alterar el valor que recibe el suscriptor.
   */
  override login(email: string, password: string): Observable<AppUser> {
    const user: AppUser = { name: email.split('@')[0] || 'Estudiante', email };
    return of(user).pipe(delay(600), tap(value => this.persist(value)));
  }

  /** Igual que `login`, pero usa el nombre que escribió el usuario en el formulario. */
  override register(name: string, email: string, password: string): Observable<AppUser> {
    const user: AppUser = { name, email };
    return of(user).pipe(delay(600), tap(value => this.persist(value)));
  }

  /** Cierra la sesión: actualiza el signal y borra el almacenamiento local. */
  override logout(): void {
    this.user.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  /** Escribe el usuario en el signal y en localStorage para que persista tras recargar. */
  private persist(user: AppUser): void {
    this.user.set(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }
}
