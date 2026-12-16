import { errors } from "@strapi/utils";

const SOLVER_NETWORK_MODULE_ID = "api::solver-network.solver-network" as const;

function relationId(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return relationId(value[0]);
  if (typeof value !== "object") return Number(value);

  const relation = value as Record<string, unknown>;
  if ("id" in relation) return Number(relation.id);
  return relationId(relation.connect ?? relation.set);
}

async function rejectSecondActive(
  active: boolean,
  solver?: number,
  network?: number,
  environment?: number,
  id?: number
) {
  if (!active || !solver || !network || !environment) return;

  const other = await strapi.db.query(SOLVER_NETWORK_MODULE_ID).findOne({
    where: {
      active: true,
      solver: { id: solver },
      network: { id: network },
      environment: { id: environment },
      ...(id ? { id: { $ne: id } } : {}),
    },
  });

  if (other) {
    throw new errors.ValidationError(
      `solver network ${other.id} is already active for this solver, network and environment`
    );
  }
}

export default {
  async beforeCreate(event) {
    const data = event.params.data ?? {};

    await rejectSecondActive(
      data.active,
      relationId(data.solver),
      relationId(data.network),
      relationId(data.environment)
    );
  },

  async beforeUpdate(event) {
    const id = event.params.where?.id;
    if (!id) return;

    const data = event.params.data ?? {};
    const existing = await strapi.db.query(SOLVER_NETWORK_MODULE_ID).findOne({
      where: { id },
      populate: ["solver", "network", "environment"],
    });

    await rejectSecondActive(
      data.active ?? existing?.active,
      relationId(data.solver) ?? existing?.solver?.id,
      relationId(data.network) ?? existing?.network?.id,
      relationId(data.environment) ?? existing?.environment?.id,
      Number(id)
    );
  },
};
