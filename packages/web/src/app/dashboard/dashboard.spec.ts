import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient, ApiError } from '../api/api-client';
import type { FreeResult } from '../api/api-client';
import { decodeMissing } from '../api/models';
import { FORECAST_JSON, FREE, MISSING_JSON, fakeApi } from '../../testing-api';
import { paise } from '@ledger/core';
import { decodeForecast } from '../api/models';
import { query } from '../../testing';
import { Dashboard } from './dashboard';

async function render(over: Parameters<typeof fakeApi>[0] = {}) {
  const api = fakeApi(over);
  TestBed.configureTestingModule({
    providers: [{ provide: ApiClient, useValue: api }, provideRouter([])],
  });
  const fixture = TestBed.createComponent(Dashboard);
  await fixture.whenStable();
  fixture.detectChanges();
  return { api, fixture, root: fixture.nativeElement as HTMLElement };
}

const missing: FreeResult = { kind: 'missing-balances', accounts: decodeMissing(MISSING_JSON) };

describe('Dashboard', () => {
  it('shows a loading state before the numbers arrive', () => {
    const api = fakeApi({ free: () => new Promise(() => undefined) });
    TestBed.configureTestingModule({
      providers: [{ provide: ApiClient, useValue: api }, provideRouter([])],
    });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Loading your numbers');
  });

  it('leads with the amount per day, then the total and payday', async () => {
    const { root } = await render();
    const hero = query(root, '.hero').textContent.replace(/\s+/g, ' ');
    expect(hero).toContain('₹1,625.00');
    expect(hero).toContain('₹32,500.00 left for 20 days, until payday on Mon, 7 Dec');
  });

  it('shows warnings as status messages', async () => {
    const { root } = await render();
    expect(query(root, '.warning').getAttribute('role')).toBe('status');
    expect(query(root, '.warning').textContent).toContain('ICICI card balance is 9 days old.');
  });

  it('shows how the number is worked out, line by line', async () => {
    const { root } = await render();
    const lines = [...query(root, '.breakdown').querySelectorAll('li')].map((li) =>
      li.textContent.replace(/\s+/g, ' ').trim(),
    );
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain('Bank and cash');
    expect(lines[0]).toContain('₹50,000.00');
    expect(lines[1]).toContain('Card dues');
  });

  it('keeps the working folded away until asked', async () => {
    const { root } = await render();
    expect((query(root, 'details.breakdown') as HTMLDetailsElement).open).toBe(false);
  });

  it('warns in words when money will run out before payday', async () => {
    const { root } = await render({
      forecast: () => Promise.resolve(decodeForecast({ ...FORECAST_JSON, runwayDays: 12 })),
    });
    expect(root.textContent).toContain('this runs out in 12 days');
  });

  it('says plainly when bills and savings already use up everything', async () => {
    const { root } = await render({
      free: () => Promise.resolve({ kind: 'ready', free: { ...FREE, freePaise: paise(-250_000) } }),
    });
    expect(root.textContent).toContain('already use up everything until payday');
    expect(root.textContent).not.toContain('runs out in');
  });

  it('lists what is coming up before payday', async () => {
    const { root } = await render();
    const upcoming = query(root, '[aria-labelledby=d-upcoming]').textContent;
    expect(upcoming).toContain('Streaming');
    expect(upcoming).toContain('Rent');
  });

  it('asks for starting balances when an account has none, and hides the totals', async () => {
    const { root } = await render({ free: () => Promise.resolve(missing) });
    expect(root.textContent).toContain('Set your starting balances');
    expect(root.textContent).toContain('ICICI card');
    expect(root.querySelector('.hero')).toBeNull();
    expect(root.querySelector('header button')).toBeNull();
    expect(root.querySelector('app-record-balances form')).not.toBeNull();
  });

  it('saves balances through the form and closes it', async () => {
    const { api, fixture, root } = await render();
    query(root, 'header button').click();
    fixture.detectChanges();
    const input = query(root, '#bal-acc-bank') as HTMLInputElement;
    input.value = '46000';
    input.dispatchEvent(new Event('input'));
    query(root, 'form').dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.recordBalance).toHaveBeenCalledWith('acc-bank', 4_600_000);
    expect(root.querySelector('app-record-balances')).toBeNull();
  });

  it('opens and closes the update form from the header button', async () => {
    const { fixture, root } = await render();
    const button = query(root, 'header button');
    expect(button.textContent.trim()).toBe('Update balances');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(root.querySelector('app-record-balances')).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.textContent.trim()).toBe('Close');
  });

  it('shows the problem with a retry when loading fails', async () => {
    let fail = true;
    const { fixture, root } = await render({
      scheduled: () =>
        fail
          ? Promise.reject(new ApiError(0, 'unreachable', 'Could not reach the server'))
          : Promise.resolve([]),
    });
    expect(root.textContent).toContain('Could not load the dashboard');
    expect(root.textContent).toContain('Could not reach the server');
    expect(root.querySelector('.hero')).toBeNull();

    fail = false;
    query(root, 'ui-state-message button').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('.hero')).not.toBeNull();
  });
});
