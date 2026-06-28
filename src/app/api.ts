import { httpResource } from '@angular/common/http';
import { Service } from '@angular/core';
import { Match, Team } from './app.model';

@Service()
export class Api {
    // private readonly baseUrl = 'http://127.0.0.1:3000';
    private readonly baseUrl = 'https://world-cup-api-one.vercel.app';
    readonly teams = httpResource<Team[]>(() => `${this.baseUrl}/teams`);
    readonly matches = httpResource<Match[]>(() => `${this.baseUrl}/matches`);
    readonly live = httpResource<Match[]>(() => `${this.baseUrl}/live`);
    readonly standings = httpResource<Match[]>(() => `${this.baseUrl}/standings`);

    getFlag(id: number): string {
        const teams = this.teams.value() || [];
        const team = teams.find(t => t.id === id);
        if (!team) return '';
        const code = team.code === 'CUR' ? 'CUW' : team.code;
        return `https://api.fifa.com/api/v3/picture/flags-sq-1/${code}`;
    }
}
