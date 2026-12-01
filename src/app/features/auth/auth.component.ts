import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth',
  imports: [FormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
/**
 * Formulario de login/registro reutilizado por dos rutas (`/login` y `/register`).
 * Las dependencias se obtienen con `inject()` en lugar de parámetros del
 * constructor; es la forma recomendada desde Angular 14 y la estándar en 19.
 */
export class AuthComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /**
   * `snapshot.data` lee los datos de la ruta de forma síncrona (una sola vez).
   * Es equivalente a suscribirse a `ActivatedRoute.data` en Angular 15, pero más
   * simple porque `mode` no cambia mientras el componente está montado.
   */
  readonly mode: 'login' | 'register' = this.route.snapshot.data['mode'] === 'register' ? 'register' : 'login';
  /** Campos enlazados con `ngModel`: siguen siendo propiedades normales, no signals. */
  name = '';
  email = '';
  password = '';
  error = '';
  loading = false;

  /**
   * Elige login o registro según `mode`, suscribe al Observable del servicio y
   * navega al destino (`returnUrl` si el guard lo dejó en la query, si no `/app`).
   * La navegación exitosa no pone `loading = false` porque el componente se
   * destruye al salir de la ruta; solo se resetea en caso de error.
   */
  submit(): void {
    this.loading = true;
    this.error = '';
    const request$ = this.mode === 'login'
      ? this.auth.login(this.email, this.password)
      : this.auth.register(this.name, this.email, this.password);
    request$.subscribe({
      next: () => this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/app'),
      error: () => {
        this.error = 'No se pudo completar la acción. Inténtalo de nuevo.';
        this.loading = false;
      }
    });
  }
}
