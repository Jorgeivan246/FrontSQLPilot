import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

/**
 * Punto de entrada de la aplicación (Angular 19).
 *
 * Equivalencia con Angular 15: antes se arrancaba con
 * `platformBrowserDynamic().bootstrapModule(AppModule)`, donde un NgModule raíz
 * declaraba los providers y el componente inicial. Aquí `bootstrapApplication`
 * arranca directamente un componente *standalone* y recibe la configuración
 * (`appConfig`) como segundo argumento; ya no existe AppModule.
 */
bootstrapApplication(AppComponent, appConfig)
  // El arranque devuelve una Promise: si falla, se registra el error en consola.
  .catch((err) => console.error(err));
