use crate::fifa::engine::associations as default_associations;
use crate::fifa::types::*;
use indexmap::IndexMap;

pub fn compute_statistics(
    tournament: &Tournament,
    associations: &[Association],
) -> TournamentStatistics {
    let association_by_id: IndexMap<&str, &Association> = associations
        .iter()
        .map(|association| (association.id.as_str(), association))
        .collect();
    let completed = tournament
        .core
        .matches
        .values()
        .filter(|match_| {
            match_.status == MatchStatus::COMPLETED && match_.winner_entry_id.is_some()
        })
        .collect::<Vec<_>>();
    let mut upsets = Vec::new();
    let mut goal_map: IndexMap<String, GoalRecord> = IndexMap::new();
    let mut confederation_wins: IndexMap<String, u32> = IndexMap::new();
    let mut biggest_wins = Vec::new();
    let mut total_goals = 0u32;
    let mut home_wins = 0u32;
    let mut away_wins = 0u32;
    let mut penalty_shootouts = 0u32;
    let mut extra_time_matches = 0u32;

    fn ensure_goal<'a>(
        goal_map: &'a mut IndexMap<String, GoalRecord>,
        entry_id: &str,
    ) -> &'a mut GoalRecord {
        goal_map
            .entry(entry_id.to_string())
            .or_insert_with(|| GoalRecord {
                entry_id: entry_id.to_string(),
                scored: 0,
                conceded: 0,
                wins: 0,
                losses: 0,
            })
    }

    for match_ in &completed {
        let (Some(home_score), Some(away_score)) = (match_.home_score, match_.away_score) else {
            continue;
        };
        let (Some(home_entry_id), Some(away_entry_id), Some(winner_entry_id)) = (
            &match_.home_entry_id,
            &match_.away_entry_id,
            &match_.winner_entry_id,
        ) else {
            continue;
        };
        let loser_entry_id = if winner_entry_id == home_entry_id {
            away_entry_id.clone()
        } else {
            home_entry_id.clone()
        };
        let Some(winner) = tournament.core.entries.get(winner_entry_id) else {
            continue;
        };
        let Some(loser) = tournament.core.entries.get(&loser_entry_id) else {
            continue;
        };
        total_goals += home_score + away_score;
        if winner_entry_id == home_entry_id {
            home_wins += 1;
        } else {
            away_wins += 1;
        }
        if match_.decided_by == Some(DecisionType::PENALTIES) {
            penalty_shootouts += 1;
        }
        if match_.decided_by == Some(DecisionType::EXTRA_TIME) {
            extra_time_matches += 1;
        }

        {
            let home_goals = ensure_goal(&mut goal_map, home_entry_id);
            home_goals.scored += home_score;
            home_goals.conceded += away_score;
        }
        {
            let away_goals = ensure_goal(&mut goal_map, away_entry_id);
            away_goals.scored += away_score;
            away_goals.conceded += home_score;
        }
        ensure_goal(&mut goal_map, winner_entry_id).wins += 1;
        ensure_goal(&mut goal_map, &loser_entry_id).losses += 1;

        if let Some(winner_association) = association_by_id.get(winner.association_id.as_str()) {
            let key = confederation_name(winner_association.confederation).to_string();
            *confederation_wins.entry(key).or_insert(0) += 1;
        }
        if winner.original_fifa_rank > loser.original_fifa_rank {
            upsets.push(Upset {
                match_id: match_.id.clone(),
                round: match_.round,
                winner_entry_id: winner.id.clone(),
                loser_entry_id: loser.id.clone(),
                winner_rank: winner.original_fifa_rank,
                loser_rank: loser.original_fifa_rank,
                ranking_gap: winner.original_fifa_rank - loser.original_fifa_rank,
            });
        }
        let winner_score = home_score.max(away_score);
        let loser_score = home_score.min(away_score);
        biggest_wins.push(BiggestWin {
            match_id: match_.id.clone(),
            winner_entry_id: winner_entry_id.clone(),
            loser_entry_id,
            margin: winner_score - loser_score,
            score: format!("{}–{}", winner_score, loser_score),
        });
    }

    let mut preliminary_qualifiers_by_round: IndexMap<String, u32> = IndexMap::new();
    for entry in tournament.core.entries.values() {
        if entry.entry_type != EntryType::PRELIMINARY {
            continue;
        }
        let reached = entry
            .eliminated_in_round
            .map(round_name_string)
            .unwrap_or_else(|| {
                if entry.status == EntryStatus::CHAMPION {
                    "CHAMPION".to_string()
                } else {
                    round_name_string(tournament.core.current_round)
                }
            });
        *preliminary_qualifiers_by_round.entry(reached).or_insert(0) += 1;
    }

    let mut goals_by_entry = goal_map.into_values().collect::<Vec<_>>();
    goals_by_entry.sort_by_key(|a| std::cmp::Reverse(a.scored));
    biggest_wins.sort_by_key(|a| std::cmp::Reverse(a.margin));
    biggest_wins.truncate(8);
    upsets.sort_by(|a, b| b.ranking_gap.total_cmp(&a.ranking_gap));

    let active = tournament
        .core
        .entries
        .values()
        .filter(|entry| {
            entry.status != EntryStatus::ELIMINATED && entry.main_bracket_seed.is_some()
        })
        .collect::<Vec<_>>();
    let seed_count = |limit: u32| {
        active
            .iter()
            .filter(|entry| entry.main_bracket_seed.unwrap_or(129) <= limit)
            .count() as u32
    };

    TournamentStatistics {
        completed_matches: completed.len() as u32,
        total_goals,
        average_goals_per_match: if completed.is_empty() {
            0.0
        } else {
            total_goals as f64 / completed.len() as f64
        },
        home_wins,
        away_wins,
        penalty_shootouts,
        extra_time_matches,
        biggest_wins,
        upsets,
        goals_by_entry,
        confederation_wins,
        seed_survival: SeedSurvival {
            top_10: seed_count(10),
            top_20: seed_count(20),
            top_50: seed_count(50),
        },
        preliminary_qualifiers_by_round,
    }
}

pub fn compute_statistics_default(tournament: &Tournament) -> TournamentStatistics {
    compute_statistics(tournament, default_associations())
}

fn confederation_name(confederation: Confederation) -> &'static str {
    match confederation {
        Confederation::UEFA => "UEFA",
        Confederation::CAF => "CAF",
        Confederation::AFC => "AFC",
        Confederation::CONCACAF => "CONCACAF",
        Confederation::CONMEBOL => "CONMEBOL",
        Confederation::OFC => "OFC",
    }
}

fn round_name_string(round: Round) -> String {
    serde_json::to_value(round)
        .ok()
        .and_then(|value| value.as_str().map(|s| s.to_string()))
        .unwrap_or_default()
}
