import { httpResource } from '@angular/common/http';
import { Service } from '@angular/core';
import { Match, Team } from './app.model';

@Service()
export class Api {
    private readonly baseUrl = 'https://world-cup-api-one.vercel.app';
    readonly teams = httpResource<Team[]>(() => `${this.baseUrl}/teams`);
    readonly matches = httpResource<Match[]>(() => `${this.baseUrl}/matches`);
    readonly live = httpResource<Match[]>(() => `${this.baseUrl}/live`);
    readonly standings = httpResource<Match[]>(() => `${this.baseUrl}/standings`);
}
