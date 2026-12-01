import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

/**
 * Tabla de rutas (configuración standalone, sin RouterModule.forRoot).
 *
 * `loadComponent` carga el componente de forma perezosa con `import()` dinámico:
 * en Angular 15 se usaba `loadChildren` apuntando a un NgModule. Cada ruta
 * devuelve una Promise con el componente, por lo que su código no se descarga
 * hasta que se visita la ruta.
 */
export const routes: Routes = [
  /** Redirección exacta de la raíz a `/app`: `pathMatch: 'full'` evita prefijos parciales. */
  { path: '', pathMatch: 'full', redirectTo: 'app' },
  /**
   * Ruta de login. `title` actualiza el título del documento sin código extra
   * (antes se usaba TitleStrategy o manipular document.title a mano).
   */
  {
    path: 'login',
    title: 'Iniciar sesión | SqlPilot',
    loadComponent: () => import('./features/auth/auth.component').then(m => m.AuthComponent)
  },
  /**
   * Reutiliza AuthComponent con `data.mode = 'register'`; el componente lee ese
   * dato con `ActivatedRoute.snapshot.data` para decidir qué formulario mostrar.
   */
  {
    path: 'register',
    title: 'Crear cuenta | SqlPilot',
    data: { mode: 'register' },
    loadComponent: () => import('./features/auth/auth.component').then(m => m.AuthComponent)
  },
  /**
   * Ruta padre protegida: `canActivate` acepta una función guard (Angular 15
   * exigía una clase que implementara `CanActivate`). Sus `children` se renderizan
   * dentro del `<router-outlet>` de ShellComponent.
   */
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell.component').then(m => m.ShellComponent),
    children: [
      /** Al entrar en `/app`, se abre `/app/setup` por defecto. */
      { path: '', pathMatch: 'full', redirectTo: 'setup' },
      /** Paso 1: elegir motor, tema y dificultad. */
      {
        path: 'setup',
        title: 'Configura tu práctica | SqlPilot',
        loadComponent: () => import('./features/setup/setup.component').then(m => m.SetupComponent)
      },
      /** Paso 2: resolver el ejercicio y ver feedback, animaciones y chat. */
      {
        path: 'challenge',
        title: 'Practica SQL | SqlPilot',
        loadComponent: () => import('./features/challenge/challenge.component').then(m => m.ChallengeComponent)
      }
    ]
  },
  /** Comodín: cualquier URL desconocida vuelve al flujo principal. */
  { path: '**', redirectTo: 'app' }
];
