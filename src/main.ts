/// <reference types="@angular/localize" />

// https://stackoverflow.com/a/75264128
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const requireCredentialHandlerModule = (import.meta as any).webpackContext('./app/credential-handlers/', {
    recursive: true,
    regExp: /\.ts$/
});
requireCredentialHandlerModule.keys().forEach(requireCredentialHandlerModule);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const requireTokenOptionModule = (import.meta as any).webpackContext('./app/token-options/', {
    recursive: true,
    regExp: /\/preload-[^/]*\.ts$/
});
requireTokenOptionModule.keys().forEach(requireTokenOptionModule);

import { ErrorHandler, importProvidersFrom } from '@angular/core';
import { GlobalErrorHandler } from './app/utils/global-error-handler';
import { AxiosService, AxiosServiceFactory } from './app/services/axios.service';
import {
    REGISTERED_TOKEN_OPTION_RESOLVERS,
    TOKEN_OPTION_RESOLVER_INJECTION_TOKEN
} from './app/token-options/token-option-resolver-registry';
import {
    REGISTERED_REQUEST_RESOLVERS,
    REQUEST_RESOLVER_INJECT_TOKEN
} from './app/token-options/request-resolver-registry';
import {
    REGISTERED_REQUEST_HANDLERS,
    REQUEST_HANDLER_INJECT_TOKEN
} from './app/token-options/request-handler-registry';
import {
    REGISTERED_TOKEN_OPTION_FIELD_COMPONENT_FACTORIES,
    TOKEN_OPTION_FIELD_COMPONENT_FACTORY_INJECTION_TOKEN
} from './app/token-options/token-option-field-component-factory-registry';
import {
    REGISTERED_CREDENTIAL_HANDLERS,
    CREDENTIAL_HANDLER_INJECT_TOKEN
} from './app/services/credential-manager.service';
import { BrowserModule, bootstrapApplication } from '@angular/platform-browser';
import { AppRoutingModule } from './app/app-routing.module';
import { FormsModule } from '@angular/forms';
import { BsDropdownModule } from 'ngx-bootstrap/dropdown';
import { provideAnimations } from '@angular/platform-browser/animations';
import { CollapseModule } from 'ngx-bootstrap/collapse';
import { ModalModule } from 'ngx-bootstrap/modal';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { TimepickerModule } from 'ngx-bootstrap/timepicker';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { AgGridModule } from 'ag-grid-angular';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatSelectModule } from '@angular/material/select';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { MatDividerModule } from '@angular/material/divider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { AppComponent } from './app/app.component';

(async () => {
    bootstrapApplication(AppComponent, {
        providers: [
            importProvidersFrom(
                BrowserModule,
                AppRoutingModule,
                FormsModule,
                BsDropdownModule.forRoot(),
                CollapseModule.forRoot(),
                ModalModule.forRoot(),
                BsDatepickerModule.forRoot(),
                TimepickerModule.forRoot(),
                TooltipModule.forRoot(),
                AgGridModule,
                DragDropModule,
                MatSelectModule,
                NgxMatSelectSearchModule,
                MatDividerModule,
                MatSlideToggleModule,
                MatButtonModule,
                MatIconModule,
                MatSnackBarModule
            ),
            { provide: ErrorHandler, useClass: GlobalErrorHandler },
            { provide: AxiosService, useFactory: AxiosServiceFactory.getAxiosService },
            ...REGISTERED_TOKEN_OPTION_RESOLVERS.map((cls) => ({
                provide: TOKEN_OPTION_RESOLVER_INJECTION_TOKEN,
                useClass: cls,
                multi: true
            })),
            ...REGISTERED_REQUEST_RESOLVERS.map((cls) => ({
                provide: REQUEST_RESOLVER_INJECT_TOKEN,
                useClass: cls,
                multi: true
            })),
            ...REGISTERED_REQUEST_HANDLERS.map((cls) => ({
                provide: REQUEST_HANDLER_INJECT_TOKEN,
                useClass: cls,
                multi: true
            })),
            ...REGISTERED_TOKEN_OPTION_FIELD_COMPONENT_FACTORIES.map((cls) => ({
                provide: TOKEN_OPTION_FIELD_COMPONENT_FACTORY_INJECTION_TOKEN,
                useClass: cls,
                multi: true
            })),
            ...REGISTERED_CREDENTIAL_HANDLERS.map((cls) => ({
                provide: CREDENTIAL_HANDLER_INJECT_TOKEN,
                useClass: cls,
                multi: true
            })),
            provideAnimations()
        ]
    }).catch((err) => console.error(err));
})();
