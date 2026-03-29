-- ============================================================
-- 베이칼 스마트 리터러시 — 집계 함수
-- Supabase SQL Editor에서 실행하세요 (01_schema.sql 이후)
-- ============================================================

-- ============================================================
-- 학교별 통계 집계 (교육청 대시보드용)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_school_stats_by_office(p_office_id UUID)
RETURNS TABLE(
  school_id       UUID,
  school_name     TEXT,
  total_students  BIGINT,
  danger_count    BIGINT,
  attention_count BIGINT,
  normal_count    BIGINT,
  avg_score       NUMERIC,
  last_activity   TEXT
) LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    s.id                                                        AS school_id,
    s.name                                                      AS school_name,
    COUNT(DISTINCT st.id)                                       AS total_students,
    COUNT(DISTINCT CASE WHEN latest_rs.risk_level = 'danger'
                        THEN st.id END)                         AS danger_count,
    COUNT(DISTINCT CASE WHEN latest_rs.risk_level = 'attention'
                        THEN st.id END)                         AS attention_count,
    COUNT(DISTINCT CASE WHEN latest_rs.risk_level = 'normal'
                        THEN st.id END)                         AS normal_count,
    ROUND(AVG(latest_rs.total_risk_score), 1)                   AS avg_score,
    COALESCE(TO_CHAR(MAX(latest_rs.calculated_at), 'YYYY-MM-DD'), '') AS last_activity
  FROM public.schools s
  LEFT JOIN public.students st ON st.school_id = s.id
  LEFT JOIN LATERAL (
    SELECT rs.risk_level, rs.total_risk_score, rs.calculated_at
    FROM   public.risk_scores rs
    WHERE  rs.student_id = st.id
    ORDER  BY rs.calculated_at DESC
    LIMIT  1
  ) latest_rs ON TRUE
  WHERE s.education_office_id = p_office_id
  GROUP BY s.id, s.name
  ORDER BY s.name;
$$;

GRANT EXECUTE ON FUNCTION public.get_school_stats_by_office(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_school_stats_by_office(UUID) TO service_role;

-- ============================================================
-- 월별 평균 점수 추이 (통계/리포트용)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_monthly_trend(p_office_id UUID)
RETURNS TABLE(
  month        TEXT,
  avg_score    NUMERIC,
  danger_count BIGINT
) LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT
    TO_CHAR(DATE_TRUNC('month', rs.calculated_at), 'YYYY-MM') AS month,
    ROUND(AVG(rs.total_risk_score), 1)                         AS avg_score,
    COUNT(CASE WHEN rs.risk_level = 'danger' THEN 1 END)       AS danger_count
  FROM   public.risk_scores rs
  JOIN   public.students  st ON st.id  = rs.student_id
  JOIN   public.schools   sc ON sc.id  = st.school_id
  WHERE  sc.education_office_id = p_office_id
    AND  rs.calculated_at >= NOW() - INTERVAL '12 months'
  GROUP  BY DATE_TRUNC('month', rs.calculated_at)
  ORDER  BY 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_monthly_trend(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_trend(UUID) TO service_role;
