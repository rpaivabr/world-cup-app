import { Component, computed, inject, signal } from '@angular/core';
import { Api } from '../../api';
import { Match } from '../../app.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export default class Home {
  protected readonly api = inject(Api);
  protected readonly isLoading = computed(() => this.api.live.isLoading() || this.api.matches.isLoading() || this.api.teams.isLoading());
  protected readonly live = computed(() => this.api.live.value() || []);
  protected readonly matches = computed(() => this.api.matches.value() || []);
  protected readonly teams = computed(() => this.api.teams.value() || []);
  protected readonly matchesByDate = computed(() => this.matches().reduce((acc, match) => {
    const date = match.fixture.date.split('T')[0];
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(match);
    return acc;
  }, {} as Record<string, Match[]>));
  protected readonly dates = computed(() => Object.keys(this.matchesByDate()));
  protected readonly today = new Date().toISOString().split('T')[0] as string;
  protected readonly dateSelected = signal(this.today);
  protected readonly todayMatches = computed(() => this.matchesByDate()[this.dateSelected()] || []);

  getFlag(id: number): string {
    console.log(this.teams())
    const team = this.teams().find(t => t.id === id);
    if (team) {
      return `https://api.fifa.com/api/v3/picture/flags-sq-1/${team.code}`;
    }
    return '';
  }

  getCode(id: number): string {
    const team = this.teams().find(t => t.id === id);
    if (team) {
      return team.code;
    }
    return '';
  }
}
