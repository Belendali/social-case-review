/* The same curtain, as an override, so it can be dropped onto any layer that
   renders once on the page rather than placed on the canvas. */
export function withEntryReveal(Component): ComponentType {
    return (props) => (
        <>
            <Component {...props} />
            <EntryReveal />
        </>
    )
}

