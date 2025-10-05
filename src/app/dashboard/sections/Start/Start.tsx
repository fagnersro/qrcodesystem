import AccordionStart from "./components/AccordionStart";

export default function Start() {
  return (
    <section className="h-screen">
      <div className="h-fit p-3 flex flex-col gap-3.5">
        {/* title */}
        <div className="">
          <span className="font-bold text-black">Acesso rápido as informações</span>
        </div>

        {/* card */}
        <div className="h-fit py-3">
          <AccordionStart />
        </div>
      </div>
    </section>
  )
}