import { Component, computed, inject, signal, effect, OnInit, OnDestroy, ElementRef, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Api } from '../../api';
import { Match, Team } from '../../app.model';

@Component({
  selector: 'app-matches',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './matches.html',
  styleUrl: './matches.scss'
})
export default class Matches implements OnInit, OnDestroy {
  protected readonly api = inject(Api);
  protected readonly getFlag = (id: number) => this.api.getFlag(id);
  
  protected readonly datesScroller = viewChild<ElementRef<HTMLDivElement>>('datesScroller');
  private pollingIntervalId: any = null;

  // Selected date filtering (defaults to first match date in API or today)
  protected readonly selectedDate = signal<string>('');

  // Sub-tab selection: 'daily' (Daily Focus) vs 'calendar' (Full Calendar)
  protected readonly activeTab = signal<'daily' | 'calendar'>('daily');

  // Status filter for Daily Focus matches: 'ALL', 'LIVE', 'FINISHED'
  protected readonly statusFilter = signal<'ALL' | 'LIVE' | 'FINISHED'>('ALL');

  // Modal State
  protected readonly selectedMatch = signal<any | null>(null);
  protected readonly isModalActive = signal<boolean>(false);
  protected readonly modalTab = signal<'timeline' | 'stats'>('timeline');
  protected readonly detailedMatch = signal<any | null>(null);
  protected readonly isModalLoading = signal<boolean>(false);

  // Goal Splash Animation Overlay State
  protected readonly isGoalOverlayActive = signal<boolean>(false);
  protected readonly lastGoalDetails = signal<{
    homeTeam: string;
    awayTeam: string;
    homeScore: number;
    awayScore: number;
  } | null>(null);

  // Simulated Live Match State
  private readonly rawSimulatedMatch = signal<any>({
    fixture: {
      id: 999999,
      status: {
        long: 'In Progress',
        short: '2H',
        elapsed: 65
      },
      date: new Date().toISOString(),
      venue: {
        name: 'SoFi Stadium',
        city: 'Los Angeles'
      }
    },
    teams: {
      home: {
        id: 6,
        name: 'Brazil',
        logo: '', // Resolved dynamically
        winner: null
      },
      away: {
        id: 9,
        name: 'Germany',
        logo: '', // Resolved dynamically
        winner: null
      }
    },
    goals: {
      home: 2,
      away: 1
    },
    events: [
      {
        time: { elapsed: 65, extra: null },
        type: 'subst',
        detail: 'Substitution',
        player: { name: 'Rodrygo' },
        assist: { name: 'Raphinha' },
        team: { id: 6, name: 'Brazil' }
      },
      {
        time: { elapsed: 45, extra: null },
        type: 'Goal',
        detail: 'Normal Goal',
        player: { name: 'Vinícius Júnior' },
        assist: { name: 'Neymar' },
        team: { id: 6, name: 'Brazil' }
      },
      {
        time: { elapsed: 32, extra: null },
        type: 'Card',
        detail: 'Yellow Card',
        player: { name: 'Joshua Kimmich' },
        assist: { name: null },
        team: { id: 9, name: 'Germany' }
      },
      {
        time: { elapsed: 12, extra: null },
        type: 'Goal',
        detail: 'Header Goal',
        player: { name: 'Thomas Müller' },
        assist: { name: 'Jamal Musiala' },
        team: { id: 9, name: 'Germany' }
      }
    ],
    statistics: [
      { type: 'Ball Possession', home: '54%', away: '46%' },
      { type: 'Total Shots', home: '12', away: '9' },
      { type: 'Pass Accuracy', home: '88%', away: '82%' }
    ]
  });

  protected readonly simulatedLiveMatch = computed(() => {
    const sim = this.rawSimulatedMatch();
    const teams = this.api.teams.value() || [];
    const bra = teams.find(t => t.name.toLowerCase() === 'brazil');
    const ger = teams.find(t => t.name.toLowerCase() === 'germany');
    return {
      ...sim,
      teams: {
        home: {
          ...sim.teams.home,
          logo: bra ? bra.logo : 'https://media.api-sports.io/football/teams/6.png'
        },
        away: {
          ...sim.teams.away,
          logo: ger ? ger.logo : 'https://media.api-sports.io/football/teams/9.png'
        }
      }
    };
  });

  // Track previous scores to trigger real Goal overlays
  private prevLiveScores = new Map<number, string>();

  constructor() {
    // Effect to monitor real API live matches
    effect(() => {
      const liveMatches = this.api.live.value() || [];
      liveMatches.forEach(m => {
        const id = m.fixture.id;
        const currentScore = `${m.goals.home}-${m.goals.away}`;
        const prevScore = this.prevLiveScores.get(id);

        if (prevScore !== undefined && prevScore !== currentScore) {
          const teamName = m.goals.home > (parseInt(prevScore.split('-')[0]) || 0) ? m.teams.home.name : m.teams.away.name;
          this.triggerGoalOverlay(teamName, m.goals.home, m.goals.away);
        }
        this.prevLiveScores.set(id, currentScore);
      });
    });

    // Effect to scroll to selected date on initial load
    let hasInitialScrolled = false;
    effect(() => {
      const dates = this.availableDates();
      const selected = this.selectedDate();
      if (dates.length > 0 && selected && !hasInitialScrolled) {
        hasInitialScrolled = true;
        this.scrollToSelectedDate(true);
      }
    });
  }

  private scrollToSelectedDate(smooth = true) {
    setTimeout(() => {
      const scrollerEl = this.datesScroller();
      if (!scrollerEl) return;
      const scroller = scrollerEl.nativeElement;
      const selectedDateStr = this.selectedDate();
      const selectedEl = scroller.querySelector(`[data-date="${selectedDateStr}"]`) as HTMLElement;
      if (selectedEl && typeof selectedEl.scrollIntoView === 'function') {
        selectedEl.scrollIntoView({
          behavior: smooth ? 'smooth' : 'auto',
          block: 'nearest',
          inline: 'center'
        });
      }
    }, 150);
  }

  ngOnInit() {
    // Determine default selected date from API matches if available
    const matches = this.api.matches.value() || [];
    if (matches.length > 0) {
      // Find today's date or use the date of the first match
      const dates = matches.map(m => m.fixture.date.split('T')[0]);
      const todayStr = new Date().toISOString().split('T')[0];
      if (dates.includes(todayStr)) {
        this.selectedDate.set(todayStr);
      } else {
        this.selectedDate.set(dates[0]);
      }
    } else {
      this.selectedDate.set(new Date().toISOString().split('T')[0]);
    }

    // Start 30s Polling Lifecycle
    this.startPolling();
  }

  ngOnDestroy() {
    this.stopPolling();
  }

  // Polling management
  private startPolling() {
    this.stopPolling();
    this.pollingIntervalId = setInterval(() => {
      this.poll();
    }, 30000);
  }

  private stopPolling() {
    if (this.pollingIntervalId) {
      clearInterval(this.pollingIntervalId);
      this.pollingIntervalId = null;
    }
  }

  private poll() {
    // Reload Live Matches API
    this.api.live.reload();

    // Increment simulated match
    const sim = this.rawSimulatedMatch();
    const currentElapsed = sim.fixture.status.elapsed;
    if (currentElapsed < 90) {
      const nextElapsed = currentElapsed + 1;

      let homeGoals = sim.goals.home;
      let awayGoals = sim.goals.away;
      let scoreChanged = false;
      let scoringTeam = '';

      // 15% chance of goal every 30s
      if (Math.random() < 0.15) {
        scoreChanged = true;
        if (Math.random() < 0.5) {
          homeGoals++;
          scoringTeam = 'Brazil';
        } else {
          awayGoals++;
          scoringTeam = 'Germany';
        }
      }

      const updatedEvents = [...sim.events];
      let updatedStats = [...sim.statistics];

      if (scoreChanged) {
        updatedEvents.unshift({
          time: { elapsed: nextElapsed, extra: null },
          type: 'Goal',
          detail: 'Normal Goal',
          player: { name: scoringTeam === 'Brazil' ? 'Vinícius Júnior' : 'Jamal Musiala' },
          assist: { name: 'Live Update' },
          team: { name: scoringTeam }
        });

        const newHomePoss = Math.floor(45 + Math.random() * 15);
        updatedStats = [
          { type: 'Ball Possession', home: `${newHomePoss}%`, away: `${100 - newHomePoss}%` },
          { type: 'Total Shots', home: `${Math.floor(10 + Math.random() * 8)}`, away: `${Math.floor(8 + Math.random() * 6)}` },
          { type: 'Pass Accuracy', home: `${Math.floor(82 + Math.random() * 8)}%`, away: `${Math.floor(80 + Math.random() * 10)}%` }
        ];

        this.triggerGoalOverlay(scoringTeam, homeGoals, awayGoals);
      }

      this.rawSimulatedMatch.set({
        ...sim,
        fixture: {
          ...sim.fixture,
          status: { ...sim.fixture.status, elapsed: nextElapsed }
        },
        goals: { home: homeGoals, away: awayGoals },
        events: updatedEvents,
        statistics: updatedStats
      });

      // If details are open for the simulated match, sync it
      if (this.selectedMatch() && this.selectedMatch().fixture.id === 999999) {
        this.detailedMatch.set(this.simulatedLiveMatch());
      }
    }
  }

  private triggerGoalOverlay(teamName: string, homeGoals: number, awayGoals: number) {
    this.lastGoalDetails.set({
      homeTeam: 'Brazil',
      awayTeam: 'Germany',
      homeScore: homeGoals,
      awayScore: awayGoals
    });
    this.isGoalOverlayActive.set(true);

    // Play sound / haptic feedback simulation could go here
    setTimeout(() => {
      this.isGoalOverlayActive.set(false);
    }, 2500);
  }

  // Date lists from all matches
  protected readonly availableDates = computed(() => {
    const matches = this.api.matches.value() || [];
    const dateSet = new Set(matches.map(m => m.fixture.date.split('T')[0]));
    return Array.from(dateSet).sort();
  });

  // Today Focus matches filtered by selected date and chip status
  protected readonly filteredMatches = computed(() => {
    const date = this.selectedDate();
    const filter = this.statusFilter();
    const matches = this.api.matches.value() || [];

    // Base filter by date
    let list = matches.filter(m => m.fixture.date.split('T')[0] === date);

    if (filter === 'LIVE') {
      list = list.filter(m => this.isMatchLive(m));
    } else if (filter === 'FINISHED') {
      list = list.filter(m => m.fixture.status.short === 'FT');
    }
    return list;
  });

  // Calendar grouped matches
  protected readonly matchesByDate = computed(() => {
    const matches = this.api.matches.value() || [];
    return matches.reduce((acc, m) => {
      const d = m.fixture.date.split('T')[0];
      if (!acc[d]) acc[d] = [];
      acc[d].push(m);
      return acc;
    }, {} as Record<string, Match[]>);
  });

  isMatchLive(match: Match): boolean {
    const status = match.fixture.status.short;
    return ['1H', '2H', 'HT', 'ET', 'P', 'LIVE'].includes(status);
  }

  // Interactivity detail modal
  openMatchDetails(match: any) {
    this.selectedMatch.set(match);
    this.isModalActive.set(true);
    this.modalTab.set('timeline');
    this.detailedMatch.set(null);
    this.isModalLoading.set(true);

    if (match.fixture.id === 999999) {
      this.detailedMatch.set(this.simulatedLiveMatch());
      this.isModalLoading.set(false);
    } else {
      fetch(`https://world-cup-api-one.vercel.app/matches/${match.fixture.id}`)
        .then(res => res.json())
        .then(data => {
          this.detailedMatch.set(data);
          this.isModalLoading.set(false);
        })
        .catch(err => {
          console.error('Error fetching match details:', err);
          this.isModalLoading.set(false);
        });
    }
  }

  closeModal() {
    this.isModalActive.set(false);
    setTimeout(() => {
      this.selectedMatch.set(null);
      this.detailedMatch.set(null);
    }, 300);
  }

  formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  }

  formatDateHeader(dateStr: string): string {
    const d = new Date(dateStr);
    const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${weekday[d.getUTCDay()]}, ${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
  }

  getEventIcon(type: string): string {
    switch (type.toLowerCase()) {
      case 'goal': return 'sports_soccer';
      case 'card': return 'style';
      case 'subst': return 'sync';
      default: return 'sports_kickoff';
    }
  }

  getEventClass(type: string, detail: string): string {
    if (type.toLowerCase() === 'goal') return 'event-goal';
    if (type.toLowerCase() === 'card') {
      return detail.toLowerCase().includes('red') ? 'event-card-red' : 'event-card-yellow';
    }
    return '';
  }

  // Helper to extract numbers for progress bar ratios
  getStatRatio(homeValStr: string, awayValStr: string): number {
    const home = parseInt(homeValStr.replace('%', '')) || 0;
    const away = parseInt(awayValStr.replace('%', '')) || 0;
    if (home + away === 0) return 50;
    return (home / (home + away)) * 100;
  }
}
