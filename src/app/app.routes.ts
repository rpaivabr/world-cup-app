import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: 'home', loadComponent: () => import('./pages/home/home') },
    { path: 'matches', loadComponent: () => import('./pages/matches/matches') },
    { path: 'standings', loadComponent: () => import('./pages/standings/standings') },
];
