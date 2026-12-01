import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { AuthService, MockAuthService } from './core/services/auth.service';

/**
 * Configuración global de la app: sustituye al array `providers` del AppModule
 * de Angular 15. Cada `provideX()` equivale a importar un módulo con providers:
 * `provideRouter` -> RouterModule.forRoot, `provideHttpClient` -> HttpClientModule,
 * `provideAnimationsAsync` -> BrowserAnimationsModule (carga diferida).
 */
export const appConfig: ApplicationConfig = {
  providers: [
    /** Agrupa varios eventos del navegador en un solo ciclo de detección de cambios. */
    provideZoneChangeDetection({ eventCoalescing: true }),
    /**
     * Registra el router. `withComponentInputBinding()` publica parámetros, query
     * params y `data` de la ruta como inputs del componente enlazado; en Angular 15
     * había que inyectar `ActivatedRoute` y suscribirse a `params`/`data`.
     */
    provideRouter(routes, withComponentInputBinding()),
    /** Habilita HttpClient para las llamadas al backend (antes HttpClientModule). */
    provideHttpClient(),
    /** Animaciones de Material cargadas de forma asíncrona para arrancar más rápido. */
    provideAnimationsAsync(),
    /**
     * Inyección por token: quien pida `AuthService` recibirá la instancia de
     * `MockAuthService`. `useExisting` reutiliza el singleton ya creado por
     * `providedIn: 'root'` en lugar de construir uno nuevo (`useClass`).
     */
    { provide: AuthService, useExisting: MockAuthService }
  ]
};
