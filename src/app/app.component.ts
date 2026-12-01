import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Componente raíz, standalone (Angular 19).
 *
 * Equivalencia con Angular 15: antes debía declararse en el array `declarations`
 * de un NgModule. Ahora el propio componente lista sus dependencias en `imports`,
 * así que no hay AppModule ni `declarations`.
 * `styleUrl` (singular) sustituye al `styleUrls: [...]` de Angular 15.
 * La única responsabilidad de este componente es mostrar el `<router-outlet>`.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {}
