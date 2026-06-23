export type Match = Pick<MatchWithDetails, 'fixture' | 'league' | 'teams' | 'goals' | 'score'>;

export type MatchWithDetails = {
    fixture: Fixture;
    league: League;
    teams: {
        home: MatchTeam;
        away: MatchTeam;
    };
    goals: Score;
    score: {
        halftime: Score;
        fulltime: Score;
        extratime: Score;
        penalty: Score;
    },
    events: Event[];
    lineups: Lineup[];
    statistics: Statistic[];
    players: Player[];
}

export type Fixture = {
    id: number;
    referee: string;
    timezone: string;
    date: string;
    timestamp: number;
    periods: {
        first: number;
        second: number;
    };
    venue: {
        id: number;
        name: string;
        city: string;
    };
    status: {
        long: string;
        short: string;
        elapsed: number;
        extra: number;
    };
}

export type League = {
    id: number;
    name: string;
    country: string;
    logo: string;
    flag: string;
    season: number;
    round: string;
    standings: boolean;
}

export type Team = {
    id: number;
    name: string;
    logo: string;
    code: string;
}

export type MatchTeam = {
    id: number;
    name: string;
    logo: string;
    winner: boolean;
}

export type Event = {
    time: {
        elapsed: number;
        extra: number;
    };
    team: Team;
    player: Player;
    assist: Player;
    type: string;
    detail: string;
}

export type Lineup = {
    team: Team;
    formation: string;
    startXI: {
        player: Player;
    }[];
    substitutes: {
        player: Player;
    }[];
}

export type Statistic = {
    type: string;
    value: string;
}

export type Player = {
    id: number;
    name: string;
    photo: string;
}

export type Score = {
    home: number;
    away: number;
}

export type MatchPrediction = {
    predictions: {
        winner: { id: number; name: string; comment: string };
        win_or_draw: boolean;
        advice: string;
        percent: { home: string; draw: string; away: string };
    };
    league: League;
    teams: {
        home: MatchTeam;
        away: MatchTeam;
    },
    goals: Score,
}

export type TeamStanding = {
    rank: number;
    team: Team;
    points: number;
    goalsDiff: number;
    group: string;
    form: string;
    status: string;
    description: string;
    all: {
        played: number;
        win: number;
        draw: number;
        lose: number;
        goals: {
            for: number;
            against: number;
        };
    };
}