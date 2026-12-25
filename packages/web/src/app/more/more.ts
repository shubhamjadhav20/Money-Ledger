import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiCard } from '../ui/card';
import { UiIcon } from '../ui/icon';
import type { IconName } from '../ui/icon';

interface Tool {
  readonly path: string;
  readonly icon: IconName;
  readonly name: string;
  readonly help: string;
}

@Component({
  selector: 'app-more',
  imports: [RouterLink, UiCard, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>More</h1>
    @for (tool of tools; track tool.path) {
      <a [routerLink]="tool.path">
        <ui-card>
          <ui-icon [name]="tool.icon" />
          <span
            ><strong>{{ tool.name }}</strong
            ><small>{{ tool.help }}</small></span
          >
        </ui-card>
      </a>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-3);
    }
    h1 {
      font-size: var(--text-xl);
    }
    a {
      color: inherit;
      text-decoration: none;
    }
    ui-card {
      display: flex;
      align-items: center;
      gap: var(--space-4);
    }
    ui-icon {
      width: 1.5rem;
      height: 1.5rem;
      flex: none;
    }
    span {
      display: grid;
    }
    small {
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }
  `,
})
export class More {
  protected readonly tools: readonly Tool[] = [
    { path: '/import', icon: 'upload', name: 'Add a bank statement', help: 'Upload a CSV or PDF' },
    {
      path: '/payday',
      icon: 'payday',
      name: 'Payday and bills',
      help: 'Pay date, rent, subscriptions',
    },
    { path: '/pots', icon: 'pots', name: 'Savings', help: 'Money you do not want to spend' },
    {
      path: '/reconcile',
      icon: 'match',
      name: 'Refunds and paybacks',
      help: 'See what cancelled out',
    },
  ];
}
