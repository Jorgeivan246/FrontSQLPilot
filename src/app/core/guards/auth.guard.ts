import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard funcional de ruta (Angular 15+; aquí se usa la versión función).
 *
 * Equivalencia con Angular 15: antes se creaba una clase `@Injectable`
 * implementando `CanActivate` y se pasaba la clase a `canActivate`. Ahora basta
 * una función `CanActivateFn` y las dependencias se obtienen con `inject()`,
 * que solo se puede llamar dentro de un contexto de inyección (como esta guard).
 *
 * @param _route Datos de la ruta; no se usan, por eso el guion bajo.
 * @param state Estado del router; `state.url` es la URL solicitada.
 * @returns `true` para permitir el acceso o un `UrlTree` que redirige a /login
 *          conservando `returnUrl` para volver tras autenticarse.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
