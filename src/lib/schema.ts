import type { TypedSchema } from 'vee-validate'

type IssuePath = PropertyKey | { key: PropertyKey }

interface StandardIssue {
  message: string
  path?: ReadonlyArray<IssuePath>
}

interface StandardSchemaLike {
  '~standard': {
    validate: (value: unknown) =>
      | {
          issues?: ReadonlyArray<StandardIssue>
          value?: unknown
        }
      | Promise<{
          issues?: ReadonlyArray<StandardIssue>
          value?: unknown
        }>
  }
}

/**
 * Adapta un esquema de Zod 4 (Standard Schema) al formato que espera
 * VeeValidate, agrupando los errores por campo.
 */
export function conEsquema(schema: StandardSchemaLike): TypedSchema {
  return {
    __type: 'VVTypedSchema',
    async parse(values) {
      const result = await schema['~standard'].validate(values)

      if (!result.issues?.length) {
        return { value: result.value, errors: [] }
      }

      const byField = new Map<string, string[]>()
      for (const issue of result.issues) {
        const path = (issue.path ?? [])
          .map((part) => (typeof part === 'object' ? part.key : part))
          .join('.')
        byField.set(path, [...(byField.get(path) ?? []), issue.message])
      }

      return {
        errors: [...byField].map(([path, errors]) => ({ path, errors })),
      }
    },
  }
}
