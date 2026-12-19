import { bookmarks, bookmarkTags, type Tag, tags } from '@/lib/database'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const isUuid = (value: string) => UUID_PATTERN.test(value)

export type EditBookmarkValues = {
  description: string | null
  id: string
  name: string
  read: boolean
  tagIds: { id: string; name: string }[]
  url: string
}

export const editBookmark = async (
  values: EditBookmarkValues,
  originalTags: Pick<Tag, 'id' | 'name'>[],
  userId: string
) => {
  const timestamp = new Date().toISOString()
  const newTags = values.tagIds
    .filter((tag) => !isUuid(tag.id))
    .map((tag) => ({
      created_at: timestamp,
      id: crypto.randomUUID(),
      name: tag.name,
      updated_at: timestamp,
      user_id: userId,
    }))

  if (newTags.length > 0) {
    await tags.insert(newTags).when('settled')
  }

  const selectedTagIds = values.tagIds.map((tag) => {
    if (isUuid(tag.id)) {
      return tag.id
    }

    const createdTag = newTags.find((candidate) => candidate.name === tag.name)
    if (!createdTag) {
      throw new Error(`Failed to create tag ${tag.name}`)
    }

    return createdTag.id
  })
  const originalTagIds = new Set(originalTags.map((tag) => tag.id))
  const selectedTagIdSet = new Set(selectedTagIds)
  const removedRelations = originalTags
    .filter((tag) => !selectedTagIdSet.has(tag.id))
    .map((tag) => ({ bookmark_id: values.id, tag_id: tag.id }))
  const addedRelations = selectedTagIds
    .filter((tagId) => !originalTagIds.has(tagId))
    .map((tagId) => ({ bookmark_id: values.id, tag_id: tagId }))

  const bookmarkTransaction = bookmarks.update(values.id, (draft) => {
    draft.description = values.description
    draft.name = values.name
    draft.read = values.read
    draft.updated_at = timestamp
    draft.url = values.url
  })

  const relationTransactions: Promise<unknown>[] = []
  if (removedRelations.length > 0) {
    relationTransactions.push(
      bookmarkTags
        .delete(
          removedRelations.map((relation) =>
            bookmarkTags.getKeyFromItem(relation)
          )
        )
        .when('settled')
    )
  }
  if (addedRelations.length > 0) {
    relationTransactions.push(
      bookmarkTags.insert(addedRelations).when('settled')
    )
  }

  await Promise.all([
    bookmarkTransaction.when('settled'),
    ...relationTransactions,
  ])
}
