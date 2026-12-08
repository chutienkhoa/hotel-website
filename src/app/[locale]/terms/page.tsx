import { policyMetadata, renderPolicyPage, type PolicyProps } from '../_policy/policy-page'

export const generateMetadata = (props: PolicyProps) => policyMetadata('terms', props)

export default function Terms(props: PolicyProps) {
  return renderPolicyPage('terms', props)
}
