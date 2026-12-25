use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum Confederation {
    CONCACAF,
    CONMEBOL,
    AFC,
    CAF,
    OFC,
    UEFA,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum RankingType {
    FIFA,
    ESTIMATED,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AmericanTeam {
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
    pub ranking_type: RankingType,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueMatch {
    pub id: String,
    pub round: u32,
    pub first_team_id: String,
    pub second_team_id: String,
    pub first_goals: Option<u32>,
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
    pub bye_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum CompetitionFormat {
    #[serde(rename = "ROUND_ROBIN_LEAGUE")]
    RoundRobinLeague,
    #[serde(rename = "FOUR_DIVISION_LEAGUE")]
    FourDivisionLeague,
    #[serde(rename = "THREE_DIVISION_LEAGUE")]
    ThreeDivisionLeague,
    #[serde(rename = "AMERICAN_CUP")]
    AmericanCup,
    #[serde(rename = "AFRICAN_CUP")]
    AfricanCup,
    #[serde(rename = "AFRICAN_THREE_DIVISION_LEAGUE")]
    AfricanThreeDivisionLeague,
    #[serde(rename = "OCEANIA_CUP")]
    OceaniaCup,
    #[serde(rename = "OCEANIA_LEAGUE")]
    OceaniaLeague,
    #[serde(rename = "UEFA_CUP")]
    UefaCup,
    #[serde(rename = "UEFA_THREE_DIVISION_LEAGUE")]
    UefaThreeDivisionLeague,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueTournament {
    pub format: CompetitionFormat,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub teams: Vec<AmericanTeam>,
    pub rounds: Vec<LeagueRound>,
    pub champion_team_id: Option<String>,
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
    pub ranking_type: RankingType,
    pub played: u32,
    pub won: u32,
    pub drawn: u32,
    pub lost: u32,
    pub goals_for: u32,
    pub goals_against: u32,
    pub goal_difference: i32,
    pub points: u32,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum DecisionType {
    #[serde(rename = "REGULATION")]
    Regulation,
    #[serde(rename = "EXTRA_TIME")]
    ExtraTime,
    #[serde(rename = "PENALTIES")]
    Penalties,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
pub enum DivisionId {
    A,
    B,
    C,
    D,
}

impl DivisionId {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::A => "A",
            Self::B => "B",
            Self::C => "C",
            Self::D => "D",
        }
    }

    pub fn lower(self) -> String {
        self.as_str().to_ascii_lowercase()
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum KnockoutStatus {
    #[serde(rename = "SCHEDULED")]
    Scheduled,
    #[serde(rename = "COMPLETED")]
    Completed,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum TournamentStatus {
    #[serde(rename = "SCHEDULED")]
    Scheduled,
    #[serde(rename = "IN_PROGRESS")]
    InProgress,
    #[serde(rename = "COMPLETED")]
    Completed,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionLeague {
    pub id: DivisionId,
    pub label: String,
    pub league: LeagueTournament,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionPositionQualifier {
    pub division_id: DivisionId,
    pub position: u32,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum LeagueKnockoutStage {
    #[serde(rename = "PROMOTION_PLAYOFF")]
    PromotionPlayoff,
    #[serde(rename = "CHAMPIONSHIP_PLAYOFF")]
    ChampionshipPlayoff,
    #[serde(rename = "RELEGATION_PLAYOFF")]
    RelegationPlayoff,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "FINAL")]
    Final,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum TargetSlot {
    First,
    Second,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MatchTarget {
    pub match_id: String,
    pub slot: TargetSlot,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LeagueKnockoutMatch {
    pub id: String,
    pub stage: LeagueKnockoutStage,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub division_id: Option<DivisionId>,
    pub match_number: u32,
    pub label: String,
    pub status: KnockoutStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_qualifier: Option<DivisionPositionQualifier>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_qualifier: Option<DivisionPositionQualifier>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_target: Option<MatchTarget>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub loser_target: Option<MatchTarget>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

impl LeagueKnockoutMatch {
    pub fn new(
        id: impl Into<String>,
        stage: LeagueKnockoutStage,
        match_number: u32,
        label: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            stage,
            division_id: None,
            match_number,
            label: label.into(),
            status: KnockoutStatus::Scheduled,
            first_team_id: None,
            second_team_id: None,
            first_source: None,
            second_source: None,
            first_qualifier: None,
            second_qualifier: None,
            winner_target: None,
            loser_target: None,
            first_score: None,
            second_score: None,
            extra_time_first_score: None,
            extra_time_second_score: None,
            penalty_first_score: None,
            penalty_second_score: None,
            expected_goals_first: None,
            expected_goals_second: None,
            winner_team_id: None,
            decided_by: None,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalTournament {
    pub format: CompetitionFormat,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AmericanTeam>,
    pub divisions: Vec<DivisionLeague>,
    pub matches: Vec<LeagueKnockoutMatch>,
    pub status: TournamentStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ThreeDivisionalTournament {
    pub format: CompetitionFormat,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AmericanTeam>,
    pub divisions: Vec<DivisionLeague>,
    pub matches: Vec<LeagueKnockoutMatch>,
    pub status: TournamentStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
pub enum CupRound {
    #[serde(rename = "QUALIFYING")]
    Qualifying,
    #[serde(rename = "ROUND_OF_32")]
    RoundOf32,
    #[serde(rename = "ROUND_OF_16")]
    RoundOf16,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "FINAL")]
    Final,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CupMatch {
    pub id: String,
    pub round: CupRound,
    pub match_number: u32,
    pub label: String,
    pub status: KnockoutStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

impl CupMatch {
    pub fn new(
        id: impl Into<String>,
        round: CupRound,
        match_number: u32,
        label: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            round,
            match_number,
            label: label.into(),
            status: KnockoutStatus::Scheduled,
            first_team_id: None,
            second_team_id: None,
            first_source: None,
            second_source: None,
            first_score: None,
            second_score: None,
            extra_time_first_score: None,
            extra_time_second_score: None,
            penalty_first_score: None,
            penalty_second_score: None,
            expected_goals_first: None,
            expected_goals_second: None,
            winner_team_id: None,
            decided_by: None,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CupTournament {
    pub format: CompetitionFormat,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AmericanTeam>,
    pub matches: Vec<CupMatch>,
    pub rounds: BTreeMap<CupRound, Vec<String>>,
    pub status: TournamentStatus,
    pub current_round: CupRound,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}
