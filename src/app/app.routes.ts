import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', redirectTo: '/matches', pathMatch: 'full' },
    { path: 'matches', loadComponent: () => import('./pages/matches/matches') },
    { path: 'standings', loadComponent: () => import('./pages/standings/standings') },
    { path: 'teams', loadComponent: () => import('./pages/teams/teams') },
];
