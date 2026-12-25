use football_championship_core::oceania;
use football_championship_core::types::{
    CompetitionFormat, Confederation, RankingType, TournamentStatus,
};
use std::collections::{BTreeMap, BTreeSet};

#[test]
fn ofc_snapshot_contains_13_member_associations_with_estimated_entries_marked() {
    let teams = oceania::oceania_teams();
    assert_eq!(teams.len(), oceania::OCEANIA_TEAM_COUNT);
    assert_eq!(teams.len(), 13);
    assert!(
        teams
            .iter()
            .all(|team| team.confederation == Confederation::OFC)
    );
    assert!(
        teams
            .windows(2)
            .all(|pair| pair[0].fifa_rank < pair[1].fifa_rank)
    );
    assert_eq!(teams[0].name, "New Zealand");
    assert_eq!(teams[0].fifa_rank, 84.0);
    assert_eq!(teams[11].name, "Tuvalu");
    assert_eq!(teams[12].name, "Kiribati");
    assert_eq!(teams[11].ranking_type, RankingType::ESTIMATED);
    assert_eq!(teams[12].ranking_type, RankingType::ESTIMATED);
    assert_eq!(
        teams
            .iter()
            .filter(|team| team.ranking_type == RankingType::FIFA)
            .count(),
        11
    );
    let ids = teams
        .iter()
        .map(|team| team.id.as_str())
        .collect::<BTreeSet<_>>();
    assert_eq!(ids.len(), 13);
}

#[test]
fn oceania_cup_has_five_qualifiers_feeding_an_eight_team_quarterfinal() {
    let cup = oceania::create_default_oceania_cup("ofc-cup-structure").unwrap();
    let teams = oceania::oceania_teams();
    assert_eq!(cup.format, CompetitionFormat::OceaniaCup);
    assert_eq!(cup.teams.len(), 13);
    assert_eq!(cup.matches.len(), oceania::OCEANIA_CUP_TOTAL_MATCHES);
    assert_eq!(cup.matches.len(), 12);
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::Qualifying].len(),
        5
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::QuarterFinals].len(),
        4
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::SemiFinals].len(),
        2
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::Final].len(),
        1
    );

    let first_qualifier = cup
        .matches
        .iter()
        .find(|match_| match_.id == "ofccup-q-1")
        .unwrap();
    assert_eq!(
        first_qualifier.first_team_id.as_deref(),
        Some(teams[3].id.as_str())
    );
    assert_eq!(
        first_qualifier.second_team_id.as_deref(),
        Some(teams[12].id.as_str())
    );
    let closest_qualifier = cup
        .matches
        .iter()
        .find(|match_| match_.id == "ofccup-q-5")
        .unwrap();
    assert_eq!(
        closest_qualifier.first_team_id.as_deref(),
        Some(teams[7].id.as_str())
    );
    assert_eq!(
        closest_qualifier.second_team_id.as_deref(),
        Some(teams[8].id.as_str())
    );

    let qf1 = cup
        .matches
        .iter()
        .find(|match_| match_.id == "ofccup-qf-1")
        .unwrap();
    assert_eq!(qf1.first_team_id.as_deref(), Some(teams[0].id.as_str()));
    assert_eq!(qf1.second_team_id, None);
    let qf4 = cup
        .matches
        .iter()
        .find(|match_| match_.id == "ofccup-qf-4")
        .unwrap();
    assert_eq!(qf4.first_team_id.as_deref(), Some(teams[1].id.as_str()));
    assert_eq!(qf4.second_team_id, None);
}

#[test]
fn oceania_cup_completes_deterministically_with_one_champion() {
    let seed = "ofc-cup-deterministic";
    let cup = oceania::create_default_oceania_cup(seed).unwrap();
    let completed = oceania::simulate_whole_oceania_cup(&cup, 0.35).unwrap();
    let replay = oceania::simulate_whole_oceania_cup(&cup, 0.35).unwrap();
    assert_eq!(completed, replay);
    assert_eq!(completed.status, TournamentStatus::Completed);
    assert!(completed.champion_team_id.is_some());
    assert!(
        completed
            .matches
            .iter()
            .all(|match_| match_.winner_team_id.is_some())
    );
    let info = oceania::oceania_cup_info(&completed);
    assert!(info.complete);
    assert_eq!(info.matches_played, 12);
    assert_eq!(info.matches_total, 12);
    assert!(
        completed
            .champion_team_id
            .is_some_and(|champion| { completed.teams.iter().any(|team| team.id == champion) })
    );
}

#[test]
fn oceania_league_is_one_single_round_robin_division_of_13() {
    let league = oceania::create_default_oceania_league("ofc-league-structure").unwrap();
    assert_eq!(league.format, CompetitionFormat::OceaniaLeague);
    assert_eq!(league.teams.len(), 13);
    assert_eq!(league.rounds.len(), oceania::OCEANIA_LEAGUE_ROUNDS);
    assert_eq!(
        league
            .rounds
            .iter()
            .map(|round| round.matches.len())
            .sum::<usize>(),
        oceania::OCEANIA_LEAGUE_MATCH_COUNT
    );
    assert!(
        league
            .rounds
            .iter()
            .all(|round| round.matches.len() == 6 && round.bye_team_id.is_some())
    );

    let mut pair_counts = BTreeMap::new();
    let mut bye_counts = BTreeMap::new();
    for round in &league.rounds {
        let mut seen = BTreeSet::new();
        if let Some(bye) = &round.bye_team_id {
            *bye_counts.entry(bye.as_str()).or_insert(0usize) += 1;
            assert!(seen.insert(bye.as_str()));
        }
        for match_ in &round.matches {
            assert!(seen.insert(match_.first_team_id.as_str()));
            assert!(seen.insert(match_.second_team_id.as_str()));
            let unordered = if match_.first_team_id < match_.second_team_id {
                (
                    match_.first_team_id.as_str(),
                    match_.second_team_id.as_str(),
                )
            } else {
                (
                    match_.second_team_id.as_str(),
                    match_.first_team_id.as_str(),
                )
            };
            *pair_counts.entry(unordered).or_insert(0usize) += 1;
        }
        assert_eq!(seen.len(), 13);
    }
    assert_eq!(pair_counts.len(), 13 * 12 / 2);
    assert!(pair_counts.values().all(|count| *count == 1));
    assert_eq!(bye_counts.len(), 13);
    assert!(bye_counts.values().all(|count| *count == 1));
}

#[test]
fn oceania_league_completes_deterministically_with_one_champion() {
    let league = oceania::create_default_oceania_league("ofc-league-deterministic").unwrap();
    let completed = oceania::simulate_whole_oceania_league(&league, 0.35).unwrap();
    let replay = oceania::simulate_whole_oceania_league(&league, 0.35).unwrap();
    assert_eq!(completed, replay);
    let info = oceania::oceania_league_info(&completed);
    assert!(info.complete);
    assert_eq!(info.played_count, 78);
    assert_eq!(info.match_count, 78);
    assert!(info.champion_team_id.is_some());
    let standings = oceania::oceania_league_standings(&completed);
    assert_eq!(standings.len(), 13);
    assert!(standings.iter().all(|row| row.played == 12));
    assert_eq!(
        standings.first().map(|row| row.team_id.as_str()),
        info.champion_team_id.as_deref()
    );
}

#[test]
fn oceania_formats_validate_team_counts_and_unknown_entities() {
    assert!(oceania::create_oceania_cup("bad", &oceania::oceania_teams()[..12]).is_err());
    assert!(oceania::create_oceania_league("bad", &oceania::oceania_teams()[..12]).is_err());

    let cup = oceania::create_default_oceania_cup("errors").unwrap();
    assert!(oceania::simulate_oceania_cup_match(&cup, "missing", 0.35).is_err());

    let league = oceania::create_default_oceania_league("errors").unwrap();
    assert!(oceania::simulate_oceania_league_match(&league, "missing", 0.35).is_err());
    assert!(oceania::simulate_oceania_league_round(&league, 99, 0.35).is_err());
}
