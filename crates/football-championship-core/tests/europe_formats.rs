use football_championship_core::europe::double_elim::{
    DE_CLUBS, DeClub, create_double_elim, double_elim_info, simulate_all as simulate_all_de,
    team_status,
};
use football_championship_core::europe::format::RatedClub;
use football_championship_core::europe::league::{
    LEAGUE_CLUBS, create_league, league_info, league_standings, record_league_result,
    round_robin_schedule, simulate_league_round,
};
use football_championship_core::europe::swiss_knockout::{
    KoRoundName, QualifiedClub, build_knockout, knockout_info, record_ko_leg, simulate_ko_round,
    tie_winner,
};

fn rated_clubs(count: usize) -> Vec<RatedClub> {
    (0..count)
        .map(|index| RatedClub {
            id: format!("club-{index}"),
            name: format!("Club {index}"),
            country: format!("Country {}", index % 8),
            rating: 98.0 - index as f64 * 0.35,
        })
        .collect()
}

fn qualified_clubs() -> Vec<QualifiedClub> {
    rated_clubs(8)
        .into_iter()
        .enumerate()
        .map(|(index, club)| QualifiedClub {
            id: club.id,
            name: club.name,
            country: club.country,
            rating: club.rating,
            rank: index + 1,
        })
        .collect()
}

fn de_clubs() -> Vec<DeClub> {
    rated_clubs(DE_CLUBS)
        .into_iter()
        .enumerate()
        .map(|(index, club)| DeClub {
            id: club.id,
            name: club.name,
            country: club.country,
            rating: club.rating,
            seed: index + 1,
        })
        .collect()
}

#[test]
fn round_robin_schedule_is_complete_and_balanced() {
    let schedule = round_robin_schedule(LEAGUE_CLUBS);
    assert_eq!(schedule.len(), 15);
    assert!(schedule.iter().all(|round| round.len() == 8));
    let mut pair_count = std::collections::BTreeMap::new();
    let mut home_count = [0usize; LEAGUE_CLUBS];
    for round in &schedule {
        let mut seen = [false; LEAGUE_CLUBS];
        for &(home, away) in round {
            assert!(!seen[home] && !seen[away]);
            seen[home] = true;
            seen[away] = true;
            home_count[home] += 1;
            *pair_count
                .entry((home.min(away), home.max(away)))
                .or_insert(0) += 1;
        }
        assert!(seen.into_iter().all(|x| x));
    }
    assert_eq!(pair_count.len(), 120);
    assert!(pair_count.values().all(|&count| count == 1));
    assert!(home_count.iter().all(|&count| count <= 15));
    assert_eq!(home_count.iter().sum::<usize>(), 120);
}

#[test]
fn league_single_and_double_complete_deterministically() {
    for double in [false, true] {
        let mut league = create_league(42, rated_clubs(LEAGUE_CLUBS), double).unwrap();
        let rounds = league.rounds.len();
        assert_eq!(rounds, if double { 30 } else { 15 });
        for round in 0..rounds {
            simulate_league_round(&mut league, round).unwrap();
        }
        let info = league_info(&league);
        assert!(info.complete);
        assert_eq!(info.matches_played, info.matches_total);
        assert!(info.champion.is_some());
        let standings = league_standings(&league);
        assert!(standings.iter().all(|row| row.played == rounds as u32));

        let mut replay = create_league(42, rated_clubs(LEAGUE_CLUBS), double).unwrap();
        for round in 0..rounds {
            simulate_league_round(&mut replay, round).unwrap();
        }
        assert_eq!(
            serde_json::to_string(&league).unwrap(),
            serde_json::to_string(&replay).unwrap()
        );
    }
}

#[test]
fn league_manual_result_is_reflected_in_standings() {
    let mut league = create_league(1, rated_clubs(LEAGUE_CLUBS), false).unwrap();
    record_league_result(&mut league, 0, 0, 4, 1).unwrap();
    let standings = league_standings(&league);
    let winner = standings
        .iter()
        .find(|row| row.club == league.rounds[0].matches[0].home)
        .unwrap();
    assert_eq!(winner.points, 3);
    assert_eq!(winner.gf, 4);
}

#[test]
fn swiss_knockout_bracket_completes_deterministically() {
    let mut knockout = build_knockout(42, qualified_clubs()).unwrap();
    assert_eq!(knockout.ties.len(), 7);
    assert_eq!(knockout.ties[0].legs[0].home, Some(7));
    assert_eq!(knockout.ties[0].legs[1].home, Some(0));

    for round in [KoRoundName::QF, KoRoundName::SF, KoRoundName::F] {
        simulate_ko_round(&mut knockout, round);
    }
    let info = knockout_info(&knockout);
    assert!(info.complete);
    assert_eq!(info.ties_decided, 7);
    assert_eq!(info.legs_played, 14);
    assert!(info.champion.is_some());
    assert!(knockout.ties.iter().all(|tie| tie_winner(tie).is_some()));

    let mut replay = build_knockout(42, qualified_clubs()).unwrap();
    for round in [KoRoundName::QF, KoRoundName::SF, KoRoundName::F] {
        simulate_ko_round(&mut replay, round);
    }
    assert_eq!(
        serde_json::to_string(&knockout).unwrap(),
        serde_json::to_string(&replay).unwrap()
    );
}

#[test]
fn swiss_knockout_manual_results_propagate() {
    let mut knockout = build_knockout(7, qualified_clubs()).unwrap();
    record_ko_leg(&mut knockout, "qf0", 0, 1, 0);
    record_ko_leg(&mut knockout, "qf0", 1, 2, 0);
    assert_eq!(tie_winner(&knockout.ties[0]), Some(0));
    let sf0 = knockout.ties.iter().find(|tie| tie.id == "sf0").unwrap();
    assert!(sf0.legs[0].home.is_some());
    assert!(sf0.legs[0].away.is_none());
}

#[test]
fn double_elimination_shape_and_completion_are_deterministic() {
    let mut de = create_double_elim(42, de_clubs()).unwrap();
    assert_eq!(
        de.winners
            .iter()
            .map(|round| round.matches.len())
            .collect::<Vec<_>>(),
        vec![64, 32, 16, 8, 4, 2, 1]
    );
    assert_eq!(
        de.losers
            .iter()
            .map(|round| round.matches.len())
            .collect::<Vec<_>>(),
        vec![32, 32, 16, 16, 8, 8, 4, 4, 2, 2, 1, 1]
    );
    assert_eq!(de.final_matches().len(), 1);
    assert!(
        de.winners[0]
            .matches
            .iter()
            .all(|m| m.home.is_some() && m.away.is_some())
    );

    simulate_all_de(&mut de);
    let info = double_elim_info(&de);
    assert!(info.complete);
    assert!(info.champion.is_some());
    assert!(info.matches_played == 254 || info.matches_played == 255);
    let statuses = team_status(&de);
    assert_eq!(statuses.iter().filter(|row| row.champion).count(), 1);
    assert_eq!(
        statuses.iter().filter(|row| row.eliminated).count(),
        DE_CLUBS - 1
    );

    let mut replay = create_double_elim(42, de_clubs()).unwrap();
    simulate_all_de(&mut replay);
    assert_eq!(
        serde_json::to_string(&de).unwrap(),
        serde_json::to_string(&replay).unwrap()
    );
}
