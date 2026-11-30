import { policyMetadata, renderPolicyPage, type PolicyProps } from '../_policy/policy-page'

export const generateMetadata = (props: PolicyProps) => policyMetadata('cancellation', props)

export default function CancellationPolicy(props: PolicyProps) {
  return renderPolicyPage('cancellation', props)
}
