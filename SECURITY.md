# Security policy

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability. Contact the maintainers through the private security reporting channel configured for this GitHub repository. Include the affected route/component, impact, reproducible steps, and any relevant versions; do not include real student data, credentials, tokens, or production secrets.

If the repository's private reporting channel is not available, contact the project maintainers privately through the organization's verified contact channel. Allow maintainers reasonable time to investigate and coordinate a fix before public disclosure.

## Response and handling

Maintainers should acknowledge a report within five business days, triage severity and affected versions, maintain a private record, and coordinate remediation and disclosure with the reporter. Rotate/revoke exposed credentials immediately through the owning provider; never paste secrets into an issue or pull request. Security fixes should include regression tests where practical and be released with an impact summary.

## Supported versions and assurance

The actively maintained default branch is the only version currently covered by this repository's security process. Automated checks and the framework mapping in `docs/security/` are risk-reduction measures, not a penetration test, certification, or statement of compliance with ASVS, CIS, SLSA, or any other standard. Hosted provider, database, SMTP, Cloudinary, and identity-provider configuration must be reviewed separately.
