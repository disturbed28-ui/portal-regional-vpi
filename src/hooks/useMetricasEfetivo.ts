import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { lerMetricasEfetivo } from '../../supabase/functions/_shared/metricas-efetivo';
export function useMetricasEfetivo(escopo: { regionalId?: string; divisaoId?: string }, enabled = true) {
  return useQuery({ queryKey: ['metricas-efetivo', escopo.regionalId, escopo.divisaoId],
    queryFn: () => lerMetricasEfetivo(supabase, escopo), enabled, staleTime: 0 });
}
