import { policyMetadata, renderPolicyPage, type PolicyProps } from '../_policy/policy-page'

export const generateMetadata = (props: PolicyProps) => policyMetadata('privacy', props)

export default function Privacy(props: PolicyProps) {
  return renderPolicyPage('privacy', props)
}
