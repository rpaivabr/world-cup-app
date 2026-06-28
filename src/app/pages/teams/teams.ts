import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Api } from '../../api';
import { Team, TeamStanding, Match } from '../../app.model';

@Component({
  selector: 'app-teams',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './teams.html',
  styleUrl: './teams.scss'
})
export default class Teams {
  protected readonly api = inject(Api);
  protected readonly getFlag = (id: number) => this.api.getFlag(id);

  protected readonly isLoading = computed(() =>
    this.api.teams.isLoading() || this.api.standings.isLoading() || this.api.matches.isLoading()
  );

  protected readonly teams = computed(() => this.api.teams.value() || []);

  // Compute overall standings across all groups
  protected readonly overallStandings = computed(() => {
    const rawGroups = this.api.standings.value() as any as TeamStanding[][] || [];
    // Filter out the overall "Group Stage" list of 3rd place teams to prevent duplicates
    const flattened = rawGroups.flat().filter(s => s.group !== 'Group Stage');
    const matches = this.api.matches.value() || [];

    const progressMap = this.getKnockoutProgress(matches);
    const hasKnockoutStarted = matches.some(m => {
      const name = (m.league?.round || '').toLowerCase();
      return name.includes('round') || name.includes('quarter') || name.includes('semi') || name.includes('final');
    });

    const teamsWithProgress = flattened.map(standing => {
      const progress = progressMap.get(standing.team.id) || {
        round: 'Group Stage',
        weight: 1,
        eliminated: false,
        active: true
      };

      let displayRound = progress.round;
      if (progress.weight === 7) {
        const match = matches.find(m => {
          const name = (m.league?.round || '').toLowerCase();
          return name.includes('final') && !name.includes('semi') && !name.includes('quarter') && !name.includes('3rd') && !name.includes('third');
        });
        if (match && (match.fixture?.status?.short === 'FT' || match.fixture?.status?.short === 'AET' || match.fixture?.status?.short === 'PEN')) {
          const homeWinner = match.teams.home.winner;
          const isHome = match.teams.home.id === standing.team.id;
          const isWinner = isHome ? homeWinner : !homeWinner;
          displayRound = isWinner ? 'Champion' : 'Runner-up';
        } else {
          displayRound = 'Final';
        }
      } else if (progress.weight === 6) {
        const match = matches.find(m => {
          const name = (m.league?.round || '').toLowerCase();
          return name.includes('3rd') || name.includes('third');
        });
        if (match && (match.fixture?.status?.short === 'FT' || match.fixture?.status?.short === 'AET' || match.fixture?.status?.short === 'PEN')) {
          const homeWinner = match.teams.home.winner;
          const isHome = match.teams.home.id === standing.team.id;
          const isWinner = isHome ? homeWinner : !homeWinner;
          displayRound = isWinner ? '3rd Place' : '4th Place';
        } else {
          displayRound = '3rd Place Play-off';
        }
      }

      return {
        ...standing,
        progress,
        displayRound
      };
    });

    // Sort by tournament progression
    const sortedTeams = [...teamsWithProgress].sort((a, b) => {
      if (b.progress.weight !== a.progress.weight) {
        return b.progress.weight - a.progress.weight;
      }

      if (a.progress.weight === 7) {
        if (a.displayRound === 'Champion') return -1;
        if (b.displayRound === 'Champion') return 1;
        if (a.displayRound === 'Runner-up') return 1;
        if (b.displayRound === 'Runner-up') return -1;
      }

      if (a.progress.weight === 6) {
        if (a.displayRound === '3rd Place') return -1;
        if (b.displayRound === '3rd Place') return 1;
        if (a.displayRound === '4th Place') return 1;
        if (b.displayRound === '4th Place') return -1;
      }

      // If we are in the Group Stage (weight 1 for both):
      if (a.progress.weight === 1) {
        if (a.rank !== b.rank) {
          return a.rank - b.rank;
        }
      }

      // Default ties sorted by group stage stats
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalsDiff !== a.goalsDiff) return b.goalsDiff - a.goalsDiff;
      return (b.all?.goals?.for || 0) - (a.all?.goals?.for || 0);
    });

    // Assign ranking numbers based on tournament rules
    return sortedTeams.map((team, idx) => {
      let rk = idx + 1;

      if (hasKnockoutStarted) {
        const w = team.progress.weight;
        if (w === 7) {
          if (team.displayRound === 'Champion') rk = 1;
          else if (team.displayRound === 'Runner-up') rk = 2;
          else rk = 1;
        } else if (w === 6) {
          if (team.displayRound === '3rd Place') rk = 3;
          else if (team.displayRound === '4th Place') rk = 4;
          else rk = 3;
        } else if (w === 5 || w === 4) {
          rk = 5;
        } else if (w === 3) {
          rk = 9;
        } else if (w === 2) {
          rk = 17;
        } else {
          rk = 33;
        }
      } else {
        const gr = team.rank;
        if (gr === 1) rk = 1;
        else if (gr === 2) rk = 13;
        else if (gr === 3) rk = 25;
        else rk = 37;
      }

      return {
        ...team,
        rk
      };
    });
  });

  // Signal for team selected in contextual detail modal
  protected readonly selectedTeam = signal<Team | null>(null);
  protected readonly isModalActive = signal<boolean>(false);

  // Compute matches filtered for the selected team
  protected readonly teamMatches = computed(() => {
    const team = this.selectedTeam();
    if (!team) return [];
    const allMatches = this.api.matches.value() || [];
    return allMatches.filter(m => m.teams.home.id === team.id || m.teams.away.id === team.id);
  });

  selectTeam(team: Team) {
    this.selectedTeam.set(team);
    this.isModalActive.set(true);
  }

  closeModal() {
    this.isModalActive.set(false);
    setTimeout(() => this.selectedTeam.set(null), 300);
  }

  getStatusClass(status: string): string {
    if (status === 'FT') return 'finished';
    if (status === 'NS') return 'upcoming';
    return 'live';
  }

  formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  }

  getOrdinal(n: number): string {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    const suffix = s[(v - 20) % 10] || s[v] || s[0];
    return `${n}${suffix}`;
  }

  private getKnockoutProgress(matches: Match[]) {
    const progressMap = new Map<number, { round: string; weight: number; eliminated: boolean; active: boolean }>();

    const getRoundInfo = (roundName: string) => {
      const name = roundName || '';
      const lower = name.toLowerCase();
      if (lower.includes('final') && !lower.includes('semi') && !lower.includes('quarter')) {
        if (lower.includes('3rd') || lower.includes('third')) {
          return { name: '3rd Place Play-off', weight: 6 };
        }
        return { name: 'Final', weight: 7 };
      }
      if (lower.includes('semi-final') || lower.includes('semi final')) {
        return { name: 'Semi-Finals', weight: 5 };
      }
      if (lower.includes('quarter-final') || lower.includes('quarter final')) {
        return { name: 'Quarter-Finals', weight: 4 };
      }
      if (lower.includes('round of 16')) {
        return { name: 'Round of 16', weight: 3 };
      }
      if (lower.includes('round of 32')) {
        return { name: 'Round of 32', weight: 2 };
      }
      return { name: 'Group Stage', weight: 1 };
    };

    matches.forEach(m => {
      if (!m.league || !m.league.round) return;
      const roundInfo = getRoundInfo(m.league.round);
      const status = m.fixture?.status?.short || '';
      const isFinished = status === 'FT' || status === 'AET' || status === 'PEN';

      const processTeam = (teamId: number, isHome: boolean) => {
        if (!teamId) return;
        const existing = progressMap.get(teamId);

        if (!existing || roundInfo.weight > existing.weight) {
          let eliminated = false;
          let active = !isFinished;

          if (isFinished && roundInfo.weight > 1) {
            const homeWinner = m.teams.home.winner;
            const awayWinner = m.teams.away.winner;
            if (isHome) {
              eliminated = homeWinner === false;
            } else {
              eliminated = awayWinner === false;
            }
          }

          progressMap.set(teamId, {
            round: roundInfo.name,
            weight: roundInfo.weight,
            eliminated,
            active
          });
        } else if (existing && roundInfo.weight === existing.weight) {
          if (isFinished) {
            const homeWinner = m.teams.home.winner;
            const awayWinner = m.teams.away.winner;
            let eliminated = existing.eliminated;
            if (isHome) {
              eliminated = homeWinner === false;
            } else {
              eliminated = awayWinner === false;
            }
            progressMap.set(teamId, {
              ...existing,
              eliminated,
              active: false
            });
          }
        }
      };

      if (m.teams && m.teams.home) processTeam(m.teams.home.id, true);
      if (m.teams && m.teams.away) processTeam(m.teams.away.id, false);
    });

    return progressMap;
  }
}
