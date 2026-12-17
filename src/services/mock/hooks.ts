import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dataService as mock } from '../data'

type Key = Parameters<typeof mock.list>[0]
export function useData<K extends Key>(key:K) { return useQuery({queryKey:[key],queryFn:()=>mock.list(key),refetchInterval:key==='campaigns'||key==='sms'?2000:false}) }
export function useAction<T>(action:(value:T)=>Promise<unknown>) { const client=useQueryClient(); return useMutation({mutationFn:action,onSuccess:()=>client.invalidateQueries()}) }

