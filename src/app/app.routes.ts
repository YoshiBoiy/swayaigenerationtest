import { Routes } from '@angular/router';
import { SearchPage } from './pages/search/search';
import { Home } from './pages/home/home';

export const routes: Routes = [
    { path: '', redirectTo: 'search', pathMatch: 'full' },
    { path: 'search', component: SearchPage },
    { path: 'home', component: Home }
];
