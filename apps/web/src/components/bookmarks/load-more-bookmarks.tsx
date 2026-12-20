import { useEffect, useRef } from "react"
import { LoadingBookmarkRow } from "../bookmark/loading-bookmark-row"
import { LoadingBookmarks } from "./loading"

export type LoadMoreBookmarksProps = {
  hasMore: boolean
  loading: boolean
  fetchMore: () => void
}

export const LoadMoreBookmarks = ({
  hasMore,
  loading,
  fetchMore,
}: LoadMoreBookmarksProps) => {
  const loader = useRef<HTMLTableRowElement>(null)

  useEffect(() => {
    const currentEl = loader.current
    if (!currentEl || loading || !hasMore) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          fetchMore()
        }
      },
      { root: null, rootMargin: "20px", threshold: 0 }
    )
    observer.observe(currentEl)

    return () => {
      observer.disconnect()
    }
  }, [fetchMore, hasMore, loading])

  if (loading) {
    return <LoadingBookmarks />
  }
  if (hasMore) {
    return <LoadingBookmarkRow key="load-more" ref={loader} />
  }
  return null
}
