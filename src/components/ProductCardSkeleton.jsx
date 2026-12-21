const ProductCardSkeleton = ({ count = 8 }) => (
  <div
    role="status"
    aria-label="Loading products"
    className="grid w-full max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
  >
    <span className="sr-only">Loading products...</span>
    {Array.from({ length: count }, (_, index) => (
      <article
        key={index}
        aria-hidden="true"
        className="flex h-full animate-pulse flex-col overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
      >
        <div className="aspect-[4/3] bg-gray-200 dark:bg-gray-700" />
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="h-3 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-4 w-5/6 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="mt-1 h-6 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="mt-auto border-t border-gray-100 pt-3 dark:border-gray-700">
            <div className="h-3 w-2/5 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </article>
    ))}
  </div>
);

export default ProductCardSkeleton;
