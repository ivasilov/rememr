import type {
  ExtractContext,
  InferResultType,
  InitialQueryBuilder,
  QueryBuilder,
} from '@tanstack/db'
import { experimental_queryOnce } from '@tanstack/supabase-db-collection'
import type { DependencyList } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export const useQueryOnce = <
  TQueryFn extends (query: InitialQueryBuilder) => QueryBuilder<any>,
  TQuery extends QueryBuilder<any> = ReturnType<TQueryFn>,
>(
  query: TQueryFn,
  deps: DependencyList = []
) => {
  type Result = InferResultType<ExtractContext<TQuery>>

  const queryRef = useRef(query)
  queryRef.current = query

  const [data, setData] = useState<Result>()
  const [error, setError] = useState<unknown>()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setError(undefined)

    experimental_queryOnce(queryRef.current, supabase)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result as Result)
        }
      })
      .catch((queryError: unknown) => {
        if (!controller.signal.aborted) {
          setError(queryError)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [...deps])

  return { data, error, isLoading }
}
