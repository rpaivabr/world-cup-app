import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Api } from '../../api';
import { TeamStanding } from '../../app.model';

@Component({
  selector: 'app-standings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './standings.html',
  styleUrl: './standings.scss',
})
export default class Standings {
  protected readonly api = inject(Api);
  protected readonly getFlag = (id: number) => this.api.getFlag(id);

  // Sub-tab selection: 'groups' | 'knockout' | 'brackets'
  protected readonly activeTab = signal<'groups' | 'knockout' | 'brackets'>('groups');

  // Selected Group selection in Group stage tab (0 to 11 for Groups A to L)
  protected readonly selectedGroupIndex = signal<number>(0);

  protected readonly isLoading = computed(() => this.api.standings.isLoading());

  // Fetch the full groups array
  protected readonly standingsGroups = computed(() => {
    return (this.api.standings.value() as any as TeamStanding[][]) || [];
  });

  // Selected group data
  protected readonly selectedGroup = computed(() => {
    const groups = this.standingsGroups();
    const index = this.selectedGroupIndex();
    return groups[index] || [];
  });

  // Group names (Group A, Group B, etc.)
  protected readonly groupNames = computed(() => {
    return this.standingsGroups().map((g, idx) => g[0]?.group || `Group ${String.fromCharCode(65 + idx)}`);
  });

  // Mock Knockout Rounds data
  protected readonly knockoutRounds = [
    {
      name: 'Round of 16',
      matches: [
        { id: 101, home: { name: 'Brazil', code: 'BRA', score: 2, logo: 'https://media.api-sports.io/football/teams/6.png' }, away: { name: 'South Korea', code: 'KOR', score: 0, logo: 'https://media.api-sports.io/football/teams/17.png' }, status: 'FT', date: 'June 29' },
        { id: 102, home: { name: 'Netherlands', code: 'NED', score: 1, logo: 'https://media.api-sports.io/football/teams/1113.png' }, away: { name: 'Croatia', code: 'CRO', score: 2, logo: 'https://media.api-sports.io/football/teams/3.png' }, status: 'FT', date: 'June 29' },
        { id: 103, home: { name: 'Argentina', code: 'ARG', score: 3, logo: 'https://media.api-sports.io/football/teams/26.png' }, away: { name: 'Australia', code: 'AUS', score: 1, logo: 'https://media.api-sports.io/football/teams/10.png' }, status: 'FT', date: 'June 30' },
        { id: 104, home: { name: 'Spain', code: 'ESP', score: 1, logo: 'https://media.api-sports.io/football/teams/9.png' }, away: { name: 'Morocco', code: 'MAR', score: 0, logo: 'https://media.api-sports.io/football/teams/31.png' }, status: 'FT', date: 'June 30' },
        { id: 105, home: { name: 'England', code: 'ENG', score: 3, logo: 'https://media.api-sports.io/football/teams/10.png' }, away: { name: 'Senegal', code: 'SEN', score: 0, logo: 'https://media.api-sports.io/football/teams/13.png' }, status: 'FT', date: 'July 01' },
        { id: 106, home: { name: 'France', code: 'FRA', score: 2, logo: 'https://media.api-sports.io/football/teams/2.png' }, away: { name: 'Poland', code: 'POL', score: 1, logo: 'https://media.api-sports.io/football/teams/24.png' }, status: 'FT', date: 'July 01' },
        { id: 107, home: { name: 'Japan', code: 'JPN', score: 1, logo: 'https://media.api-sports.io/football/teams/12.png' }, away: { name: 'Belgium', code: 'BEL', score: 3, logo: 'https://media.api-sports.io/football/teams/1.png' }, status: 'FT', date: 'July 02' },
        { id: 108, home: { name: 'Portugal', code: 'POR', score: 6, logo: 'https://media.api-sports.io/football/teams/27.png' }, away: { name: 'Switzerland', code: 'SUI', score: 1, logo: 'https://media.api-sports.io/football/teams/15.png' }, status: 'FT', date: 'July 02' }
      ]
    },
    {
      name: 'Quarter-Finals',
      matches: [
        { id: 201, home: { name: 'Brazil', code: 'BRA', score: null, logo: 'https://media.api-sports.io/football/teams/6.png' }, away: { name: 'Croatia', code: 'CRO', score: null, logo: 'https://media.api-sports.io/football/teams/3.png' }, status: 'NS', date: 'July 04' },
        { id: 202, home: { name: 'Argentina', code: 'ARG', score: null, logo: 'https://media.api-sports.io/football/teams/26.png' }, away: { name: 'Spain', code: 'ESP', score: null, logo: 'https://media.api-sports.io/football/teams/9.png' }, status: 'NS', date: 'July 04' },
        { id: 203, home: { name: 'England', code: 'ENG', score: null, logo: 'https://media.api-sports.io/football/teams/10.png' }, away: { name: 'France', code: 'FRA', score: null, logo: 'https://media.api-sports.io/football/teams/2.png' }, status: 'NS', date: 'July 05' },
        { id: 204, home: { name: 'Belgium', code: 'BEL', score: null, logo: 'https://media.api-sports.io/football/teams/1.png' }, away: { name: 'Portugal', code: 'POR', score: null, logo: 'https://media.api-sports.io/football/teams/27.png' }, status: 'NS', date: 'July 05' }
      ]
    },
    {
      name: 'Semi-Finals',
      matches: [
        { id: 301, home: { name: 'Winner QF1', code: 'QF1', score: null, logo: '' }, away: { name: 'Winner QF2', code: 'QF2', score: null, logo: '' }, status: 'NS', date: 'July 09' },
        { id: 302, home: { name: 'Winner QF3', code: 'QF3', score: null, logo: '' }, away: { name: 'Winner QF4', code: 'QF4', score: null, logo: '' }, status: 'NS', date: 'July 10' }
      ]
    },
    {
      name: 'Final',
      matches: [
        { id: 401, home: { name: 'Winner SF1', code: 'SF1', score: null, logo: '' }, away: { name: 'Winner SF2', code: 'SF2', score: null, logo: '' }, status: 'NS', date: 'July 19' }
      ]
    }
  ];
}
