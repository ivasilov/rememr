import { eq, materialize, useLiveInfiniteQuery } from '@tanstack/react-db'
import { useSearch } from '@tanstack/react-router'
import { useMemo } from 'react'
import { Bookmarks } from '@/components/bookmarks'
import { bookmarks, bookmarkTags, tags as tagCollection } from '@/lib/database'

const PAGE_SIZE = 20

type TagBookmarksProps = {
  tags: string[]
}

export const TagBookmarks = ({ tags }: TagBookmarksProps) => {
  const searchQuery = useSearch({
    strict: false,
    select: (search) => search.q as string | undefined,
  })
  const normalizedSearch = searchQuery?.toLocaleLowerCase() ?? ''
  const tagId = tags.at(0) ?? ''
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isLoadingError,
    isCrashed,
    isFetchingNextPage,
    isLoading,
  } = useLiveInfiniteQuery(
    (query) =>
      query
        .from({ bookmarkTag: bookmarkTags })
        .where(({ bookmarkTag }) => eq(bookmarkTag.tag_id, tagId))
        .innerJoin({ bookmark: bookmarks }, ({ bookmarkTag, bookmark }) =>
          eq(bookmarkTag.bookmark_id, bookmark.id)
        )
        .orderBy(({ bookmark }) => bookmark.created_at, 'desc')
        .orderBy(({ bookmark }) => bookmark.id, 'desc')
        .select(({ bookmark }) => ({
          ...bookmark,
          tags: materialize(
            query
              .from({ relation: bookmarkTags })
              .where(({ relation }) => eq(relation.bookmark_id, bookmark.id))
              .innerJoin({ tag: tagCollection }, ({ relation, tag }) =>
                eq(relation.tag_id, tag.id)
              )
              .select(({ tag }) => ({ id: tag.id, name: tag.name }))
          ),
        })),
    { pageSize: PAGE_SIZE }
  )

  const filteredBookmarks = useMemo(
    () =>
      normalizedSearch
        ? data.filter((bookmark) =>
            bookmark.name.toLocaleLowerCase().includes(normalizedSearch)
          )
        : data,
    [data, normalizedSearch]
  )

  return (
    <Bookmarks
      bookmarks={filteredBookmarks}
      fetchMore={fetchNextPage}
      hasMore={hasNextPage}
      isError={isLoadingError || isCrashed}
      isFetchingMore={isFetchingNextPage}
      isLoading={isLoading}
    />
  )
}
