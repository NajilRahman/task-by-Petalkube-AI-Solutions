design doc
===

quick overview of how the app is set up and how we handle negative stock and atomic transfers

database schema
---
we use mongoose with four schemas
- user - stores login info (username and hashed pass) plus role (admin/shopper)
- product - name and unique sku (has unique index in db)
- store - warehouse names
- stock - linking product and store. has a unique compound index on {product, store} so we don't duplicate and quantity min is 0

negative stock and concurrency
---
if two admins try to subtract stock at the same time a normal read-then-write check in JS will fail due to race conditions. stock can go negative

to fix this we do the check in the mongo query filter itself


Stock.findOneAndUpdate({
  product: productId,
  store: storeId,
  quantity: { $gte: Math.abs(amount) }
}, {
  $inc: { quantity: amount }
})


basically if the current stock is less than the deduction amount the query finds no document (because of the $gte check) and returns null instead of updating. the controller checks this and throws a 400. since mongo updates are atomic this is 100% safe from concurrent requests

atomic transfers
---
transfers need to be all-or-nothing (atomic) so we dont end up with stock removed from A but not added to B. we use standard mongodb transactions for this

1 start session and transaction
2 deduct from source store (using the $gte check). if it fails we abort
3 add to dest store (using upsert)
4 commit the transaction. if anything fails we rollback

standalone db fallback:
since transactions need replica sets and some local developer setups run standalone mongo we added a fallback. it runs the source decrement first. if it succeeds it runs the dest increment. if dest fails it runs a compensating update to restore source stock
