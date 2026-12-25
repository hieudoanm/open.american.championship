use indexmap::IndexMap;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[allow(non_camel_case_types)]
pub enum Confederation {
    UEFA,
    CAF,
    AFC,
    CONCACAF,
    CONMEBOL,
    OFC,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[allow(non_camel_case_types)]
pub enum PreliminaryConfederation {
    UEFA,
    CAF,
    AFC,
    CONCACAF,
    CONMEBOL,
    OFC,
    CROSS_CONFEDERATION,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Association {
    pub id: String,
    pub fifa_team_id: String,
    pub name: String,
    pub country_code: String,
    pub confederation: Confederation,
    pub fifa_rank: f64,
    pub previous_rank: f64,
    pub total_points: f64,
    pub rated_matches: u32,
    pub flag_url: String,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[allow(non_camel_case_types)]
pub enum Round {
    PRELIMINARY,
    ROUND_128,
    ROUND_64,
    ROUND_32,
    ROUND_16,
    QUARTER_FINALS,
    SEMI_FINALS,
    FINAL,
}

impl Round {
    pub fn as_str(self) -> &'static str {
        match self {
            Round::PRELIMINARY => "PRELIMINARY",
            Round::ROUND_128 => "ROUND_128",
            Round::ROUND_64 => "ROUND_64",
            Round::ROUND_32 => "ROUND_32",
            Round::ROUND_16 => "ROUND_16",
            Round::QUARTER_FINALS => "QUARTER_FINALS",
            Round::SEMI_FINALS => "SEMI_FINALS",
            Round::FINAL => "FINAL",
        }
    }

    pub fn from_name(name: &str) -> Option<Self> {
        Some(match name {
            "PRELIMINARY" => Round::PRELIMINARY,
            "ROUND_128" => Round::ROUND_128,
            "ROUND_64" => Round::ROUND_64,
            "ROUND_32" => Round::ROUND_32,
            "ROUND_16" => Round::ROUND_16,
            "QUARTER_FINALS" => Round::QUARTER_FINALS,
            "SEMI_FINALS" => Round::SEMI_FINALS,
            "FINAL" => Round::FINAL,
            _ => return None,
        })
    }
}

fn serialize_round_map<S, V>(map: &BTreeMap<Round, V>, serializer: S) -> Result<S::Ok, S::Error>
where
    V: Serialize + Clone,
    S: serde::Serializer,
{
    let converted: BTreeMap<String, V> = map
        .iter()
        .map(|(key, value)| (key.as_str().to_string(), value.clone()))
        .collect();
    converted.serialize(serializer)
}

fn deserialize_round_map<'de, D, V>(deserializer: D) -> Result<BTreeMap<Round, V>, D::Error>
where
    V: Deserialize<'de>,
    D: serde::Deserializer<'de>,
{
    let converted: BTreeMap<String, V> = BTreeMap::deserialize(deserializer)?;
    converted
        .into_iter()
        .map(|(key, value)| {
            Round::from_name(&key)
                .map(|round| (round, value))
                .ok_or_else(|| serde::de::Error::custom(format!("Unknown round {key}")))
        })
        .collect()
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum MatchStatus {
    SCHEDULED,
    IN_PROGRESS,
    COMPLETED,
    POSTPONED,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum EntryStatus {
    ACTIVE,
    ELIMINATED,
    CHAMPION,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum EntryType {
    DIRECT,
    PRELIMINARY,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum DecisionType {
    REGULATION,
    EXTRA_TIME,
    PENALTIES,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum Realism {
    SIMPLE,
    BALANCED,
    ADVANCED,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum UpsetFrequency {
    LOW,
    NORMAL,
    HIGH,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum HomeAdvantage {
    OFF,
    NORMAL,
    STRONG,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SimulationSettings {
    pub realism: Realism,
    pub upset_frequency: UpsetFrequency,
    pub home_advantage: HomeAdvantage,
    pub team_form: bool,
    pub extra_time: bool,
    pub penalties: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TournamentConfiguration {
    pub edition: String,
    pub competition_year: u32,
    pub random_seed: String,
    pub settings: SimulationSettings,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TeamRatings {
    pub overall: f64,
    pub attack: f64,
    pub defense: f64,
    pub goalkeeper: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TournamentEntry {
    pub id: String,
    pub tournament_id: String,
    pub association_id: String,
    pub original_fifa_rank: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub main_bracket_seed: Option<u32>,
    pub entry_type: EntryType,
    pub status: EntryStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub eliminated_in_round: Option<Round>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MatchStatistics {
    pub possession_home: u32,
    pub possession_away: u32,
    pub shots_home: u32,
    pub shots_away: u32,
    pub shots_on_target_home: u32,
    pub shots_on_target_away: u32,
    pub expected_goals_home: f64,
    pub expected_goals_away: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SimulationDetails {
    pub seed: String,
    pub upset: bool,
    pub ranking_gap: f64,
    pub home_expected_goals: f64,
    pub away_expected_goals: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Match {
    pub id: String,
    pub tournament_id: String,
    pub round: Round,
    pub match_number: u32,
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub region: Option<String>,
    pub scheduled_date: String,
    pub scheduled_month: u32,
    pub scheduled_year: u32,
    pub status: MatchStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_entry_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_entry_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub home_entry_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub away_entry_id: Option<String>,
    pub neutral_venue: bool,
    pub stadium: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub home_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub away_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_home_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_away_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_home_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_away_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_entry_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub statistics: Option<MatchStatistics>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub simulation: Option<SimulationDetails>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PreliminaryGroup {
    pub confederation: PreliminaryConfederation,
    pub entrant_ids: Vec<String>,
    pub match_ids: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TournamentCore {
    pub id: String,
    pub name: String,
    pub edition: String,
    pub competition_year: u32,
    pub ranking_snapshot_date: String,
    pub random_seed: String,
    pub configuration: TournamentConfiguration,
    pub status: TournamentStatus,
    pub current_round: Round,
    pub entries: IndexMap<String, TournamentEntry>,
    pub matches: IndexMap<String, Match>,
    #[serde(
        serialize_with = "serialize_round_map",
        deserialize_with = "deserialize_round_map"
    )]
    pub rounds: BTreeMap<Round, Vec<String>>,
    pub preliminary_groups: Vec<PreliminaryGroup>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_entry_id: Option<String>,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[allow(non_camel_case_types)]
pub enum TournamentStatus {
    SCHEDULED,
    IN_PROGRESS,
    COMPLETED,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Tournament {
    #[serde(flatten)]
    pub core: TournamentCore,
    #[serde(
        default,
        serialize_with = "serialize_round_map",
        deserialize_with = "deserialize_round_map"
    )]
    pub round_snapshots: BTreeMap<Round, TournamentCore>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueMatch {
    pub id: String,
    pub round: u32,
    pub first_team_id: String,
    pub second_team_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_goals: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_goals: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueRound {
    pub number: u32,
    pub matches: Vec<LeagueMatch>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bye_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueTournament {
    pub id: String,
    pub name: String,
    pub seed: String,
    pub teams: Vec<Association>,
    pub rounds: Vec<LeagueRound>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueStandingRow {
    pub rank: u32,
    pub team_id: String,
    pub team_name: String,
    pub country_code: String,
    pub confederation: Confederation,
    pub fifa_rank: f64,
    pub played: u32,
    pub won: u32,
    pub drawn: u32,
    pub lost: u32,
    pub goals_for: u32,
    pub goals_against: u32,
    pub goal_difference: i32,
    pub points: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionLeague {
    pub id: u8,
    pub label: String,
    pub league: LeagueTournament,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalLeagueTournament {
    pub id: String,
    pub name: String,
    pub season: u32,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<Association>,
    pub divisions: Vec<DivisionLeague>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionMovement {
    pub division_id: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
    pub promoted_team_ids: Vec<String>,
    pub relegated_team_ids: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueInfo {
    pub team_count: usize,
    pub round_count: usize,
    pub match_count: usize,
    pub played_count: usize,
    pub complete: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalLeagueInfo {
    pub season: u32,
    pub team_count: usize,
    pub division_count: usize,
    pub match_count: usize,
    pub played_count: usize,
    pub complete: bool,
    pub completed_divisions: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Upset {
    pub match_id: String,
    pub round: Round,
    pub winner_entry_id: String,
    pub loser_entry_id: String,
    pub winner_rank: f64,
    pub loser_rank: f64,
    pub ranking_gap: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GoalRecord {
    pub entry_id: String,
    pub scored: u32,
    pub conceded: u32,
    pub wins: u32,
    pub losses: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BiggestWin {
    pub match_id: String,
    pub winner_entry_id: String,
    pub loser_entry_id: String,
    pub margin: u32,
    pub score: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SeedSurvival {
    pub top_10: u32,
    pub top_20: u32,
    pub top_50: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TournamentStatistics {
    pub completed_matches: u32,
    pub total_goals: u32,
    pub average_goals_per_match: f64,
    pub home_wins: u32,
    pub away_wins: u32,
    pub penalty_shootouts: u32,
    pub extra_time_matches: u32,
    pub biggest_wins: Vec<BiggestWin>,
    pub upsets: Vec<Upset>,
    pub goals_by_entry: Vec<GoalRecord>,
    pub confederation_wins: IndexMap<String, u32>,
    pub seed_survival: SeedSurvival,
    pub preliminary_qualifiers_by_round: IndexMap<String, u32>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ValidationCounts {
    pub associations: u32,
    pub preliminary_entrants: u32,
    pub direct_qualifiers: u32,
    pub preliminary_matches: u32,
    pub knockout_matches: u32,
    pub total_matches: u32,
    pub champion: u32,
    pub eliminated: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ValidationResult {
    pub valid: bool,
    pub errors: Vec<String>,
    pub counts: ValidationCounts,
}
