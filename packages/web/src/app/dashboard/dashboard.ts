import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { perDay } from '@ledger/core';
import { formatDay, plural } from '../format';
import { UiButton } from '../ui/button';
import { UiCard } from '../ui/card';
import { UiMoney } from '../ui/money';
import { UiStateMessage } from '../ui/state-message';
import { DashboardStore } from './dashboard-store';
import type { BalanceEntry } from './dashboard-store';
import { RecordBalances } from './record-balances';

@Component({
  selector: 'app-dashboard',
  imports: [RecordBalances, RouterLink, UiButton, UiCard, UiMoney, UiStateMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);
  protected readonly editingBalances = signal(false);

  protected readonly formatDay = formatDay;
  protected readonly plural = plural;
  protected readonly daily = perDay;

  constructor() {
    void this.store.load();
  }

  protected reload(): void {
    void this.store.load();
  }

  protected async save(entries: BalanceEntry[]): Promise<void> {
    if (await this.store.saveBalances(entries)) this.editingBalances.set(false);
  }
}
