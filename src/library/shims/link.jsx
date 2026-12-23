export default function Link({ href, prefetch, scroll, replace, ...props }) { return <a href={href?.pathname || href} {...props} /> }
