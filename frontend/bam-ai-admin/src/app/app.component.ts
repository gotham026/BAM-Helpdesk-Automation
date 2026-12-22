import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-container">
      <header class="top-nav">
        <div class="logo">
          <strong>BAM 3</strong> AI Automation Ops
        </div>
        <div class="system-mode">
          Mode: <span class="badge" [class.dry-run]="systemMode() === 'DRY_RUN'">{{ systemMode() }}</span>
        </div>
      </header>
      <div class="main-layout">
        <aside class="sidebar">
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/tickets" routerLinkActive="active">Helpdesk Tickets</a>
          <a routerLink="/human-review" routerLinkActive="active">Human Review</a>
          <a routerLink="/rules" routerLinkActive="active">Automation Rules</a>
          <a routerLink="/playground" routerLinkActive="active">AI Playground</a>
          <a routerLink="/audit" routerLinkActive="active">Audit Logs</a>
        </aside>
        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-container { display: flex; flex-direction: column; height: 100vh; font-family: system-ui, sans-serif; }
    .top-nav { display: flex; justify-content: space-between; align-items: center; padding: 12px 24px; background: #0f172a; color: white; }
    .main-layout { display: flex; flex: 1; overflow: hidden; }
    .sidebar { width: 240px; background: #1e293b; color: #94a3b8; display: flex; flex-direction: column; padding: 16px; gap: 8px; }
    .sidebar a { color: #cbd5e1; text-decoration: none; padding: 10px 14px; border-radius: 6px; }
    .sidebar a.active, .sidebar a:hover { background: #334155; color: white; }
    .content { flex: 1; padding: 24px; overflow-y: auto; background: #f8fafc; }
    .badge { padding: 4px 8px; border-radius: 4px; font-weight: bold; background: #e2e8f0; color: #0f172a; }
    .badge.dry-run { background: #fef08a; color: #854d0e; }
  `]
})
export class AppComponent {
  systemMode = signal<'OFF' | 'DRY_RUN' | 'LIVE'>('DRY_RUN');
}
