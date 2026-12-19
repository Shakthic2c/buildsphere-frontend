
import { Injectable, NgZone } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;

          prompt: () => void;

          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
            }
          ) => void;
        };
      };
    };
  }
}

@Injectable({
  providedIn: 'root'
})
export class GoogleAuthService {

  private readonly clientId = environment.googleClientId;

  private readonly credentialSubject = new Subject<string>();

  readonly credential$: Observable<string> =
    this.credentialSubject.asObservable();

  constructor(private ngZone: NgZone) {}

  isConfigured(): boolean {
    return (
      !!environment.enableGoogleGsiButton &&
      !!this.clientId &&
      this.clientId.endsWith('.apps.googleusercontent.com') &&
      !this.clientId.includes('YOUR_ACTUAL')
    );
  }

  private loadGoogleScript(): Promise<void> {
    if (window.google?.accounts?.id) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Google Identity Services timed out'));
      }, 5000);

      const finish = (ok: boolean, err?: Error) => {
        clearTimeout(timeoutId);
        if (ok) resolve();
        else reject(err ?? new Error('Google Identity Services failed to load'));
      };

      let script = document.querySelector(
        'script[src="https://accounts.google.com/gsi/client"]'
      ) as HTMLScriptElement | null;

      if (script) {
        // Script tag already in DOM (e.g. index.html); poll briefly if still loading
        const start = Date.now();
        const check = () => {
          if (window.google?.accounts?.id) {
            finish(true);
          } else if (Date.now() - start > 4500) {
            finish(false, new Error('Google Identity Services did not initialize'));
          } else {
            setTimeout(check, 100);
          }
        };
        check();
        return;
      }

      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;

      script.addEventListener('load', () => {
        if (window.google?.accounts?.id) {
          finish(true);
        } else {
          finish(false, new Error('Google Identity Services did not initialize'));
        }
      }, { once: true });

      script.addEventListener('error', () => {
        finish(false, new Error('Google Identity Services failed to load'));
      }, { once: true });

      document.head.appendChild(script);
    });
  }

  async initializeAndRender(
    buttonContainer: HTMLElement
  ): Promise<boolean> {

    if (!this.isConfigured()) {
      return false;
    }

    try {
      await this.loadGoogleScript();

      if (!window.google?.accounts?.id) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: this.clientId,

        callback: (response: { credential: string }) => {
          this.ngZone.run(() => {
            if (response?.credential) {
              this.credentialSubject.next(response.credential);
            }
          });
        }
      });

      buttonContainer.innerHTML = '';

      window.google.accounts.id.renderButton(
        buttonContainer,
        {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          width: 340,
          shape: 'rectangular'
        }
      );

      return true;

    } catch (error) {
      console.error('Google initialization failed:', error);
      return false;
    }
  }

  promptOneTap(): void {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    }
  }
}
