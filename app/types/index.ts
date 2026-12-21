export interface Trend {
  name: string
  mentions: number
  score: number
  growth_pct: number
  sources: string[]
}

export type LifecyclePhase = 'rising' | 'peaking' | 'stable' | 'declining'

/** Every key is optional: the backend stores breakdown as free-form JSON. */
export interface TrendBreakdown {
  recent_mentions?: number
  previous_mentions?: number
  baseline_weekly?: number
  expected_weekly?: number
  volume_factor?: number
  lift?: number
  volume_weight?: number
  diversity?: number
  quality?: number
  sources?: string[]
  active_days?: number
  raw?: number
}

/** `{}` when the lifecycle computation failed, so every key is optional. */
export interface TrendLifecycle {
  name?: string
  phase?: LifecyclePhase
  momentum?: number
}

export interface TrendDetail {
  trend: Trend & {
    /** `''` or null both mean "no link". */
    top_url: string | null
    calculated_at: string
    score_version: number
  }
  breakdown: TrendBreakdown | null
  explanation: string | null
  history: { mentions: number; score: number; calculated_at: string }[]
  posts: { source: string; url: string; description: string; stars: number; collected_at: string }[]
  /** For correlated entries `score` is a correlation coefficient, not an emergence score. */
  related: { name: string; score: number }[]
  lifecycle: TrendLifecycle
}

export type ConfidenceLabel = 'high' | 'medium' | 'low'

export interface Prediction {
  name: string
  /** Model rows: calibrated probability (about 0.04-0.30). Rule rows: 0.4 or 0.6. */
  confidence: number
  /** Absent on payloads from older backends. */
  confidence_label?: ConfidenceLabel
  rank?: number
  source?: 'model' | 'rule'
  model_version?: string | null
  reasons?: string[]
  signals: string[]
  /** `''` or null both mean "no link". */
  url: string | null
  predicted_at: string
}

export interface PredictionsMeta {
  base_rate: number | null
  as_of: string | null
}

export interface StatusResponse {
  generated_at: string
  overall: 'ok' | 'degraded' | 'stale'
  datasets: {
    mentions: { last_at: string | null; stale: boolean }
    trends: { last_day: string | null; stale: boolean }
    predictions: { last_at: string | null; stale: boolean }
    daily_stats: { last_day: string | null; stale: boolean }
  }
  sources: { name: string; last_at: string | null; mentions_24h: number; stale: boolean }[]
  models: { name: string; version: number; created_at: string | null }[]
}

export interface TrackRecordModel {
  model_version: string
  resolved: number
  hits: number
  precision: number | null
  base_rate: number | null
  lift: number | null
  weekly: { week: string; resolved: number; hits: number; precision: number | null }[]
}

export interface TrackRecordResponse {
  generated_at: string
  days: number
  models: TrackRecordModel[]
  recent: {
    name: string
    model_version: string
    confidence: number
    predicted_at: string
    outcome: 'pending' | 'trended' | 'not_trended'
    hit: boolean
  }[]
  pending: number
  definition: string
}

export interface MethodologyResponse {
  score: {
    version: number
    name: string
    formula: string
    constants: Record<string, number>
  }
  labels: {
    horizon_days: number
    hit: string
    trend_model_labels: { A: string; B: string }
  }
  predictions: {
    source: 'model' | 'rule'
    models: {
      name: string
      version: number
      metrics: Record<string, number | null>
      created_at: string | null
      is_active: boolean
    }[]
    baselines: Record<
      string,
      {
        pr_auc: number | null
        precision_at_10: number | null
        roc_auc: number | null
        prevalence: number | null
      }
    >
  }
  sources: { name: string; description: string; last_at: string | null; mentions_14d: number }[]
  coverage: {
    mentions_since: string | null
    stats_since: string | null
    trends_v2_since: string | null
  }
  review: { approved: number; candidate: number; rejected: number; process: string }
}

export interface Category {
  name: string
  keyword_count: number
  top_trends: { name: string; score: number }[]
}

export interface Stats {
  total_mentions: number
  total_trends: number
  total_predictions: number
  active_sources: string[]
  last_run: string
}
